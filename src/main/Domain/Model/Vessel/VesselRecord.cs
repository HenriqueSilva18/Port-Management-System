namespace Domain.Model.Vessel;

using System.ComponentModel.DataAnnotations;
using System;
using System.Linq;

public class VesselRecord : IVesselRecord
{

    [Key]
    private IMO _imo;
    
    private string _name;
    private string _owner;
    private IVesselType _vesselType;
    
    public IMO IMO
    {
        get { return _imo; }
    }
    
    public string Name
    {
        get { return _name; }
    }
    
    public string Owner
    {
        get { return _owner; }
    }
    
    public IVesselType VesselType // <--- ADICIONADO
    {
        get { return _vesselType; }
    }
    
    
    // Construtor privado para persistência.
    private VesselRecord() {} 
    
    // Construtor público com validação.
    public VesselRecord(string imoValue, string name, string owner, IVesselType vesselType)
    {
        if (!IsValidParameters(name, owner))
        {
            throw new ArgumentException("Argumentos inválidos passados ao construtor VesselRecord.");
        }
        
        if (vesselType == null)
        {
            throw new ArgumentNullException(nameof(vesselType), "O VesselType não pode ser nulo.");
        }
        
        _imo = new IMO(imoValue); // A validação do 'imoValue' é delegada ao construtor
        _name = name;
        _owner = owner;
        _vesselType = vesselType;
    }
    
    // Método de validação dos parâmetros 'name' e 'owner'.
    private bool IsValidParameters(string name, string owner)
    {
        // Validação para Name
        if( string.IsNullOrWhiteSpace(name) ||
            name.Length > 50 || // Limite de 50 caracteres
            ContainsAny(name, ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"])) // Proíbe números
            return false;

        // Validação para Owner
        if( string.IsNullOrWhiteSpace(owner) ||
            owner.Length > 50 || // Limite de 50 caracteres
            ContainsAny(owner, ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"])) // Proíbe números
            return false;
        
        return true;
    }
    
    // Método helper "ContainsAny"
    private bool ContainsAny(string stringToCheck, params string[] parameters)
    {
        return parameters.Any(parameter => stringToCheck.Contains(parameter));
    }
    
    public bool UpdateName(string name)
    {
        if( string.IsNullOrWhiteSpace(name) ||
            name.Length > 50 ||
            ContainsAny(name, ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"]))
            return false;
            
        _name = name;
        return true;
    }
    
    public bool UpdateOwner(string owner)
    {
        if( string.IsNullOrWhiteSpace(owner) ||
            owner.Length > 50 ||
            ContainsAny(owner, ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"]))
            return false;
            
        _owner = owner;
        return true;
    }
    
    public bool UpdateVesselType(IVesselType vesselType)
    {
        if (vesselType == null)
            return false;
            
        _vesselType = vesselType;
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