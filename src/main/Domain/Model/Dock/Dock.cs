namespace Domain.Model.Dock;

using System.ComponentModel.DataAnnotations;
using System.Collections.Generic;
using System.Linq;
using System;
using Domain.Model.Shared;
using Domain.Model.Vessel;

// Represents the Dock entity
public class Dock : IDock
{
    // Primary Key
    [Key]
    public Identifier Id { get; private set; }
    
    public Location Location { get; private set; }
    public string Name { get; private set; }
    public double Length { get; private set; }
    public double Depth { get; private set; }
    public double MaxDraft { get; private set; }
    public ICollection<IVesselType> AllowedVesselTypes { get; private set; }
    
    // Private constructor for persistence
    private Dock() {}
    
    // Public constructor for creating a new Dock
    public Dock(Identifier id, Location location, string name, double length, double depth, double maxDraft, ICollection<IVesselType> allowedVesselTypes)
    {
        // 1. Validate Value Objects
        if (id == null) 
            throw new ArgumentNullException(nameof(id));
        
        if (location == null) 
            throw new ArgumentNullException(nameof(location));
            
        // 2. Validate the ID prefix (Business Rule)
        if (string.IsNullOrWhiteSpace(id.Value) || !id.Value.StartsWith("DCK"))
        {
            throw new ArgumentException("Dock ID is invalid. It must start with the prefix 'DCK'.");
        }
        
        // 3. Validate other parameters
        if (!IsValidParameters(name, length, depth, maxDraft, allowedVesselTypes))
        {
            throw new ArgumentException("Invalid arguments passed to the Dock constructor. Check Name, Dimensions, or the List of VesselTypes.");
        }

        // 4. Assign values
        this.Id = id;
        this.Location = location;
        this.Name = name;
        this.Length = length;
        this.Depth = depth;
        this.MaxDraft = maxDraft;
        this.AllowedVesselTypes = allowedVesselTypes;
    }

    // Validates the primitive parameters for the constructor and updates
    private bool IsValidParameters(string name, double length, double depth, double maxDraft, ICollection<IVesselType> vesselTypes)
    {
        // Validation for Name: Not empty, max 50 chars
        if (string.IsNullOrWhiteSpace(name) || name.Length > 50 )
            return false;

        // Validation for dimensions: Must be positive values
        if (length <= 0) return false;
        if (depth <= 0) return false;
        if (maxDraft <= 0) return false;

        // Validation for the collection (Business Rule: "one or more")
        if (vesselTypes == null || !vesselTypes.Any())
            return false;
            
        return true;
    }

    // Updates the Dock's location
    public bool UpdateLocation(Location newLocation)
    {
        if (newLocation == null)
        {
            return false;
        }
        this.Location = newLocation;
        return true;
    }

    // Updates the Dock's name
    public bool UpdateName(string name)
    {
        // Validation: Not empty, max 50 chars
        if (string.IsNullOrWhiteSpace(name) || name.Length > 50)
            return false;

        this.Name = name;
        return true;
    }

    // Updates the Dock's physical dimensions
    public bool UpdateDimensions(double length, double depth, double maxDraft)
    {
        // Validation: Must be positive values
        if (length <= 0 || depth <= 0 || maxDraft <= 0)
            return false;

        this.Length = length;
        this.Depth = depth;
        this.MaxDraft = maxDraft;
        return true;
    }
    
    // Adds an allowed vessel type to the list.
    public bool AddVesselType(IVesselType vesselType)
    {
        if (vesselType == null || this.AllowedVesselTypes.Contains(vesselType))
        {
            return false; // Do not add nulls or duplicates
        }
        this.AllowedVesselTypes.Add(vesselType);
        return true;
    }
    
    // Removes an allowed vessel type. Ensures the list never becomes empty.
    public bool RemoveVesselType(IVesselType vesselType)
    {
        // Business Rule: "one or more"
        if (vesselType == null || !this.AllowedVesselTypes.Contains(vesselType) || this.AllowedVesselTypes.Count <= 1)
        {
            return false; // Cannot remove if it's the last one
        }
        return this.AllowedVesselTypes.Remove(vesselType);
    }
    
    // --- Interface Implementation ---

    public Identifier GetId()
    {
        return this.Id;
    }

    public Location GetLocation()
    {
        return this.Location;
    }

    public string GetName()
    {
        return this.Name;
    }

    public double GetLength()
    {
        return this.Length;
    }

    public double GetDepth()
    {
        return this.Depth;
    }

    public double GetMaxDraft()
    {
        return this.MaxDraft;
    }

    public IEnumerable<IVesselType> GetAllowedVesselTypes()
    {
        return this.AllowedVesselTypes.AsEnumerable();
    }
}