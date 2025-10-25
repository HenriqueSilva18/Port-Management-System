namespace Application.Services.Dock;

using Application.DTO.Dock;
using Domain.Model.Dock;
using Domain.Model.Shared;
using Domain.Model.Vessel;
using Domain.IRepository.Dock;
using Domain.IRepository.Vessel;
using Domain.Factory.Dock;
using Application.Utils;
using DataModel.UnitOfWork;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

// Concrete implementation of the IDockService.
public class DockService : IDockService
{
    private readonly IUnitOfWork _unitOfWork;
    private readonly IDockFactory _dockFactory;
    
    // Define constants for ID generation
    private const string DOCK_PREFIX = "DCK";
    private const string DOCK_DEFAULT_ID = "DCK0000001";

    public DockService(IUnitOfWork unitOfWork, IDockFactory dockFactory)
    {
        _unitOfWork = unitOfWork;
        _dockFactory = dockFactory;
    }
    
    // Gets all Docks.
    public async Task<IEnumerable<DockDTO>> GetAllAsync()
    {
        // Use the repository via UnitOfWork
        IEnumerable<Dock> docks = await _unitOfWork.DockRepository.GetAllAsync();
        
        // Convert domain entities to DTOs
        return DockDTO.ToDTO(docks);
    }
    
    // Gets a specific Dock by its string ID.
    public async Task<DockDTO> GetByIdAsync(string idValue)
    {
        Identifier id;
        try
        {
            // Validate and create the Identifier Value Object
            id = new Identifier(idValue);
        }
        catch (ArgumentException ex)
        {
            return null; // Invalid ID format
        }

        Dock dock = await _unitOfWork.DockRepository.GetByIdAsync(id);

        if (dock == null)
        {
            return null; // Not found
        }
        
        return DockDTO.ToDTO(dock);
    }

    // Searches for Docks based on optional filter criteria.
    public async Task<IEnumerable<DockDTO>> SearchAsync(string? nameFilter, string? locationFilter, string? vesselTypeName)
    {
        var docks = await _unitOfWork.DockRepository.SearchAsync(nameFilter, locationFilter, vesselTypeName);
        return DockDTO.ToDTO(docks);
    }

    // Creates a new Dock.
    public async Task<DockDTO> CreateDockAsync(DockDTO dto, List<string> errorMessages)
    {
        try
        {
            // 1. Generate the next sequential ID
            string lastId = await _unitOfWork.DockRepository.GetLastDockIdValueAsync();
            string newIdValue = IdentifierUtils.GenerateNextId(DOCK_PREFIX, lastId, DOCK_DEFAULT_ID);

            // 2. Convert DTO's list of strings (VesselType names)
            // into a collection of domain entities (ICollection<IVesselType>)
            ICollection<IVesselType> allowedVesselTypes = 
                await LoadVesselTypesFromNames(dto.AllowedVesselTypeNames, errorMessages);
            
            // If any vessel type was not found, LoadVesselTypesFromNames will add an error
            if (errorMessages.Any())
            {
                return null;
            }

            // 3. Use the Factory to create the Domain entity
            Dock dock = _dockFactory.NewDock(
                newIdValue,
                dto.Location,
                dto.Name,
                dto.Length,
                dto.Depth,
                dto.MaxDraft,
                allowedVesselTypes
            );

            // 4. Add to the repository and save the transaction
            await _unitOfWork.DockRepository.Add(dock);
            await _unitOfWork.CompleteAsync();

            // 5. Convert the new domain entity back to a DTO and return
            return DockDTO.ToDTO(dock);
        }
        catch (Exception ex)
        {
            // Catches validation errors from the entity constructor
            errorMessages.Add(ex.Message);
            return null;
        }
    }

    // Updates an existing Dock.
    public async Task<DockDTO> UpdateDockAsync(string idValue, DockDTO dto, List<string> errorMessages)
    {
        Identifier id;
        try
        {
            id = new Identifier(idValue);
        }
        catch (ArgumentException ex)
        {
            errorMessages.Add($"Invalid ID format: {ex.Message}");
            return null;
        }
        
        // 1. Fetch the existing domain entity
        Dock dock = await _unitOfWork.DockRepository.GetByIdAsync(id);
        if (dock == null)
        {
            errorMessages.Add($"Dock with ID '{idValue}' not found.");
            return null;
        }

        try
        {
            // 2. Update simple properties using entity methods
            dock.UpdateName(dto.Name);
            dock.UpdateLocation(new Location(dto.Location));
            dock.UpdateDimensions(dto.Length, dto.Depth, dto.MaxDraft);

            // 3. Synchronize the complex collection (M-M relationship)
            bool syncOk = await SynchronizeVesselTypes(dock, dto.AllowedVesselTypeNames, errorMessages);
            if (!syncOk)
            {
                // An error occurred (e.g., vessel type not found or tried to remove last type)
                return null;
            }

            // 4. Tell the repository to update and save the transaction
            await _unitOfWork.DockRepository.Update(dock, errorMessages);
            await _unitOfWork.CompleteAsync();

            // 5. Return the updated DTO
            return DockDTO.ToDTO(dock);
        }
        catch (Exception ex)
        {
            // Catches validation errors from entity methods
            errorMessages.Add(ex.Message);
            return null;
        }
    }

    // --- Private Helper Methods ---

    // Converts a list of vessel type names into a collection of IVesselType entities.
    private async Task<ICollection<IVesselType>> LoadVesselTypesFromNames(ICollection<string> typeNames, List<string> errorMessages)
    {
        var vesselTypes = new List<IVesselType>();
        
        if (typeNames == null || !typeNames.Any())
        {
            // This is a validation error, the domain entity constructor will catch it,
            // but we can be more explicit here.
            errorMessages.Add("A dock must have at least one allowed vessel type.");
            return null;
        }

        foreach (var name in typeNames)
        {
            var vesselType = await _unitOfWork.VesselTypeRepository.GetByNameAsync(name);
            if (vesselType == null)
            {
                errorMessages.Add($"VesselType with name '{name}' not found.");
                // Return immediately if any type is invalid
                return null;
            }
            vesselTypes.Add(vesselType);
        }
        return vesselTypes;
    }

    // Compares the dock's current list of vessel types with the desired list and applies changes.
    private async Task<bool> SynchronizeVesselTypes(Dock dock, ICollection<string> desiredTypeNames, List<string> errorMessages)
    {
        var currentTypeNames = dock.GetAllowedVesselTypes()
                                   .Select(vt => vt.GetName())
                                   .ToHashSet();
        
        var desiredTypesSet = desiredTypeNames.ToHashSet();

        // 1. Find types to REMOVE
        var namesToRemove = currentTypeNames.Where(n => !desiredTypesSet.Contains(n)).ToList();
        foreach (string nameToRemove in namesToRemove)
        {
            IVesselType typeToRemove = dock.GetAllowedVesselTypes().First(vt => vt.GetName() == nameToRemove);
            
            // Try to remove. The Dock entity will block if it's the last item.
            if (!dock.RemoveVesselType(typeToRemove))
            {
                errorMessages.Add($"Cannot remove type '{nameToRemove}'. A Dock must have at least one allowed vessel type.");
                return false;
            }
        }

        // 2. Find types to ADD
        var namesToAdd = desiredTypesSet.Where(n => !currentTypeNames.Contains(n)).ToList();
        foreach (string nameToAdd in namesToAdd)
        {
            // Get the IVesselType entity from the repository
            IVesselType typeToAdd = await _unitOfWork.VesselTypeRepository.GetByNameAsync(nameToAdd);
            if (typeToAdd == null)
            {
                errorMessages.Add($"VesselType '{nameToAdd}' to add was not found.");
                return false;
            }
            
            // Add (The Dock entity will handle duplicates)
            dock.AddVesselType(typeToAdd);
        }

        return true;
    }
}