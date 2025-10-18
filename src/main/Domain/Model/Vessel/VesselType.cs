namespace Domain.Model.Vessel;

using System.ComponentModel.DataAnnotations;
using System.Linq;
using System;

public class VesselType : IVesselType
{

    [Key]
    private string _name;
    
    private string _description;
    private int _capacity;
    private int _maxRows;
    private int _maxBays;
    private int _maxTier;
    
    
    public string Name
    {
        get { return _name; }
    }
    public string Description
    {
        get { return _description; }
    }
    public int Capacity
    {
        get { return _capacity; }
    }
    public int MaxRows
    {
        get { return _maxRows; }
    }
    public int MaxBays
    {
        get { return _maxBays; }
    }
    public int MaxTier
    {
        get { return _maxTier; }
    }
    

    // Construtor privado para persistência
    private VesselType() {} 
    
    // Construtor público com validação
    public VesselType(string name, string description, int capacity, int maxRows, int maxBays, int maxTier)
    {
        // Validação dos parâmetros antes da atribuição
        if (!IsValidParameters(name, description, capacity, maxRows, maxBays, maxTier))
        {
            throw new ArgumentException("Invalid arguments passed to VesselType constructor.");
        }
        
        _name = name;
        _description = description;
        _capacity = capacity;
        _maxRows = maxRows;
        _maxBays = maxBays;
        _maxTier = maxTier;
    }

    // Método de validação principal
    private bool IsValidParameters(string name, string description, int capacity, int maxRows, int maxBays, int maxTier)
    {
        // Validação para Name
        if( string.IsNullOrWhiteSpace(name) ||
            name.Length > 50 || // Mesmo limite de 50 caracteres
            ContainsAny(name, ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"])) // Proíbe números
            return false;

        // Validação simples para Description
        if( string.IsNullOrWhiteSpace(description) ||
            description.Length > 255) // Um limite de tamanho
            return false;
        
        // Validação para os valores numéricos (não podem ser 0 ou negativos)
        if (capacity <= 0) return false;
        if (maxRows <= 0) return false;
        if (maxBays <= 0) return false;
        if (maxTier <= 0) return false;
        
        return true;
    }
    
    // Método helper "ContainsAny"
    private bool ContainsAny(string stringToCheck, params string[] parameters)
    {
        return parameters.Any(parameter => stringToCheck.Contains(parameter));
    }
    
    public bool UpdateDescription(string description)
    {
        if( string.IsNullOrWhiteSpace(description) || description.Length > 255)
            return false;
            
        _description = description;
        return true;
    }

    public bool UpdateCapacity(int capacity)
    {
        if (capacity <= 0)
            return false;
        
        _capacity = capacity;
        return true;
    }

    public bool UpdateMaxRows(int maxRows)
    {
        if (maxRows <= 0)
            return false;
            
        _maxRows = maxRows;
        return true;
    }

    public bool UpdateMaxBays(int maxBays)
    {
        if (maxBays <= 0)
            return false;
            
        _maxBays = maxBays;
        return true;
    }

    public bool UpdateMaxTier(int maxTier)
    {
        if (maxTier <= 0)
            return false;
            
        _maxTier = maxTier;
        return true;
    }
    

    public string GetName()
    {
        return this.Name;
    }

    public string GetDescription()
    {
        return this.Description;
    }

    public int GetCapacity()
    {
        return this.Capacity;
    }

    public int GetMaxRows()
    {
        return this.MaxRows;
    }

    public int GetMaxBays()
    {
        return this.MaxBays;
    }

    public int GetMaxTier()
    {
        return this.MaxTier;
    }
}