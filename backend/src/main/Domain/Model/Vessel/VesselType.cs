namespace Domain.Model.Vessel;

using System.ComponentModel.DataAnnotations;

// Represents the Vessel Type entity
public class VesselType : IVesselType
{
    // Primary Key
    [Key]
    public string Name { get; private set; }
    
    public string Description { get; private set; }
    public int Capacity { get; private set; }
    public int MaxRows { get; private set; }
    public int MaxBays { get; private set; }
    public int MaxTier { get; private set; }
    
    // Private constructor for persistence
    private VesselType() {}

    // Public constructor for creating a new VesselType
    public VesselType(string name, string description, int capacity, int maxRows, int maxBays, int maxTier) 
    {
        // Validate PK first
        if (!IsValidName(name))
        {
            throw new ArgumentException("Invalid arguments: Name must not be null, empty, or just whitespace.");
        }
        
        // Validate other properties
        if (!IsValidUpdateParameters(description, capacity, maxRows, maxBays, maxTier))
        {
            throw new ArgumentException("Invalid arguments for VesselType details.");
        }
        
        this.Name = name;
        this.Description = description;
        this.Capacity = capacity;
        this.MaxRows = maxRows;
        this.MaxBays = maxBays;
        this.MaxTier = maxTier;
    }

    // Validation for the Primary Key (Name)
    private bool IsValidName(string name) 
    {
        // Validation: not null, not empty, not just whitespace, and max length
        if (string.IsNullOrWhiteSpace(name) || name.Length > 100)
            return false;
        
        return true;
    }
    
    // Validation for non-key properties (used for creation and update)
    private bool IsValidUpdateParameters(string description, int capacity, int maxRows, int maxBays, int maxTier)
    {
        // Description cannot be null, empty, or just whitespace
        if (string.IsNullOrWhiteSpace(description))
            return false;

        // All numeric values must be positive.
        if (capacity <= 0 || maxRows <= 0 || maxBays <= 0 || maxTier <= 0)
            return false;
            
        return true;
    }

    // Method to update non-key properties
    public bool UpdateDetails(string description, int capacity, int maxRows, int maxBays, int maxTier)
    {
        if (IsValidUpdateParameters(description, capacity, maxRows, maxBays, maxTier))
        {
            this.Description = description;
            this.Capacity = capacity;
            this.MaxRows = maxRows;
            this.MaxBays = maxBays;
            this.MaxTier = maxTier;
            return true;
        }

        return false;
    }

    // --- Implementation of IVesselType ---
    
    public string GetName() {
        return this.Name;
    }

    public string GetDescription() {
        return this.Description;
    }

    public int GetCapacity() {
        return this.Capacity;
    }

    public int GetMaxRows() {
        return this.MaxRows;
    }

    public int GetMaxBays() {
        return this.MaxBays;
    }

    public int GetMaxTier() {
        return this.MaxTier;
    }
}