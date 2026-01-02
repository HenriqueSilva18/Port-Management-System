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
    public async Task<DockDTO> CreateDockAsync(DockInputDTO inputDto, List<string> errorMessages)
    {
        try
        {
            // 1. Generate the next sequential ID
            string lastId = await _unitOfWork.DockRepository.GetLastDockIdValueAsync();
            string newIdValue = IdentifierUtils.GenerateNextId(DOCK_PREFIX, lastId, DOCK_DEFAULT_ID);

            // 2. Convert DTO's list of strings
            ICollection<IVesselType> allowedVesselTypes = 
                await LoadVesselTypesFromNames(inputDto.AllowedVesselTypeNames, errorMessages);
            
            if (errorMessages.Any())
            {
                return null;
            }

            // 3. Use the Factory...
            Dock dock = _dockFactory.NewDock(
                newIdValue,
                inputDto.Location,
                inputDto.Name,
                inputDto.Length,
                inputDto.Depth,
                inputDto.MaxDraft,
                allowedVesselTypes
            );

            // 4. Add to the repository and save
            await _unitOfWork.DockRepository.Add(dock);
            await _unitOfWork.CompleteAsync();

            // 5. Convert back to a DTO and return
            return DockDTO.ToDTO(dock);
        }
        catch (Exception ex)
        {
            errorMessages.Add(ex.Message);
            return null;
        }
    }

    // Updates an existing Dock.
    public async Task<DockDTO> UpdateDockAsync(string idValue, DockInputDTO inputDto, List<string> errorMessages)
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
            dock.UpdateName(inputDto.Name);
            dock.UpdateLocation(new Location(inputDto.Location));
            dock.UpdateDimensions(inputDto.Length, inputDto.Depth, inputDto.MaxDraft);

            // 3. Synchronize the collection (M-M relationship)
            bool syncOk = await SynchronizeVesselTypes(dock, inputDto.AllowedVesselTypeNames, errorMessages);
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

        // 1. Find types to ADD first
        var namesToAdd = desiredTypesSet.Where(n => !currentTypeNames.Contains(n)).ToList();
        foreach (string nameToAdd in namesToAdd)
        {
            // Get the IVesselType entity from the repository
            IVesselType typeToAdd = await _unitOfWork.VesselTypeRepository.GetByNameAsync(nameToAdd);
            if (typeToAdd == null)
            {
                errorMessages.Add($"VesselType '{nameToAdd}' to add was not found.");
                return false; // Fail fast if a type to add doesn't exist
            }

            // Add (The Dock entity will handle duplicates if any, though the logic here avoids adding existing ones)
            dock.AddVesselType(typeToAdd);
        }

        // 2. Find types to REMOVE second
        var namesToRemove = currentTypeNames.Where(n => !desiredTypesSet.Contains(n)).ToList();
        foreach (string nameToRemove in namesToRemove)
        {
            // Find the actual IVesselType object currently associated with the dock
            IVesselType? typeToRemove = dock.GetAllowedVesselTypes().FirstOrDefault(vt => vt.GetName() == nameToRemove);

            if (typeToRemove != null) // Check if it still exists before trying to remove
            {
                 // Try to remove. The Dock entity will block if it's the last item.
                if (!dock.RemoveVesselType(typeToRemove))
                {
                    errorMessages.Add($"Cannot remove type '{nameToRemove}'. A Dock must have at least one allowed vessel type. This might indicate an issue with the desired type list.");
                    return false;
                }
            }
        }

        // Final check: Ensure the list is not empty after synchronization (defensive check)
        if (!dock.GetAllowedVesselTypes().Any())
        {
             errorMessages.Add($"Synchronization resulted in an empty list of allowed vessel types.");
             return false;
        }

        return true;
    }

    // Deletes a Dock by its string ID.
    public async Task<bool> DeleteAsync(string idValue, List<string> errorMessages)
    {
        Identifier id;
        try
        {
            id = new Identifier(idValue);
        }
        catch (ArgumentException ex)
        {
            errorMessages.Add($"Invalid ID format: {ex.Message}");
            return false;
        }

        // 1. Fetch the existing domain entity
        Dock dock = await _unitOfWork.DockRepository.GetByIdAsync(id);
        if (dock == null)
        {
            errorMessages.Add($"Dock with ID '{idValue}' not found.");
            return false;
        }

        try
        {
            // 2. Remove from the repository
            _unitOfWork.DockRepository.Remove(dock);
            await _unitOfWork.CompleteAsync();

            return true;
        }
        catch (Exception ex)
        {
            errorMessages.Add($"Error deleting dock: {ex.Message}");
            return false;
        }
    }
}