namespace Domain.Model.Vessel;

using System.ComponentModel.DataAnnotations;
using System;
using System.Linq;

// Represents the Vessel Record entity
public class VesselRecord : IVesselRecord
{

    [Key]
    public IMO IMO { get; private set; }
    public string Name { get; private set; }
    public string Owner { get; private set; }
    public IVesselType VesselType { get; private set; }
    
    // Private constructor for persistence
    private VesselRecord() {} 
    
    // Public constructor for creating a new VesselRecord
    public VesselRecord(string imoValue, string name, string owner, IVesselType vesselType)
    {
        if (!IsValidParameters(name, owner))
        {
            throw new ArgumentException("Invalid parameters: name and owner must be within 50 characters long without any numbers.");
        }
        
        if (vesselType == null)
        {
            throw new ArgumentNullException(nameof(vesselType), "VesselType cannot be null.");
        }
        
        IMO = new IMO(imoValue); // Constructor is responsible for validating imo number.
        Name = name;
        Owner = owner;
        VesselType = vesselType;
    }
    
    // Validation for name and owner
    private bool IsValidParameters(string name, string owner)
    {
        // Validation for name
        if( string.IsNullOrWhiteSpace(name) ||
            name.Length > 50 || //50 characters limit
            ContainsAny(name, ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"])) // Forbids numbers
            return false;

        // Validation for name
        if( string.IsNullOrWhiteSpace(owner) ||
            owner.Length > 50 || // 50 characters limit
            ContainsAny(owner, ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"])) // Forbids numbers
            return false;
        
        return true;
    }
    
    // Helper Method
    private bool ContainsAny(string stringToCheck, params string[] parameters)
    {
        return parameters.Any(parameter => stringToCheck.Contains(parameter));
    }
    
    // Method to update non-key properties
    public bool UpdateDetails(string name, string owner, IVesselType vesselType)
    {
        if (UpdateName(name)&&UpdateOwner(owner)&&UpdateVesselType(vesselType)) {
            return true;
        }

        return false;
    }
    
    public bool UpdateName(string name)
    {
        if( string.IsNullOrWhiteSpace(name) ||
            name.Length > 50 ||
            ContainsAny(name, ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"]))
            return false;
            
        Name = name;
        return true;
    }
    
    public bool UpdateOwner(string owner)
    {
        if( string.IsNullOrWhiteSpace(owner) ||
            owner.Length > 50 ||
            ContainsAny(owner, ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"]))
            return false;
            
        Owner = owner;
        return true;
    }
    
    public bool UpdateVesselType(IVesselType vesselType)
    {
        if (vesselType == null)
            return false;
            
        VesselType = vesselType;
        return true;
    }

    public IMO GetIMO()
    {
        return this.IMO;
    }

    public string GetName()
    {
        return this.Name;
    }

    public string GetOwner()
    {
        return this.Owner;
    }
    
    public IVesselType GetVesselType()
    {
        return this.VesselType;
    }
}