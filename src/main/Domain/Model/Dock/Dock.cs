namespace Domain.Model.Dock;

using System.ComponentModel.DataAnnotations;
using System.Collections.Generic;
using System.Linq;
using System;
using Domain.Model.Shared;
using Domain.Model.Vessel;

public class Dock : IDock
{
    [Key]
    private Identifier _id;
    
    private Location _location;
    private string _name;
    private double _length;
    private double _depth;
    private double _maxDraft;
    private ICollection<IVesselType> _availableVesselTypes;
    
    
    
    public Identifier Id
    {
        get { return _id; }
    }
    
    public Location Location
    {
        get { return _location; }
    }
    
    public string Name
    {
        get { return _name; }
    }
    
    public double Length
    {
        get { return _length; }
    }
    
    public double Depth
    {
        get { return _depth; }
    }
    
    public double MaxDraft
    {
        get { return _maxDraft; }
    }
    
    public ICollection<IVesselType> AvailableVesselTypes
    {
        get { return _availableVesselTypes; }
    }
    
    // Construtor privado para persistência
    private Dock() {}
    
    // Construtor público com validação
    public Dock(string idValue, string locationValue, string name, double length, double depth, double maxDraft, ICollection<IVesselType> availableVesselTypes)
    {
        // Validar parâmetros primitivos e a coleção
        if (!IsValidParameters(name, length, depth, maxDraft, availableVesselTypes))
        {
            throw new ArgumentException("Argumentos inválidos passados ao construtor da Doca (Dock). Verifique Nome, Dimensões ou Lista de VesselTypes.");
        }

        // Validar o ID da Doca "DCK"
        if (string.IsNullOrWhiteSpace(idValue) || !idValue.StartsWith("DCK"))
        {
            throw new ArgumentException("O ID da Doca (Dock) é inválido. Deve começar com o prefixo 'DCK'.");
        }
        
        // Criar Value Objects
        _id = new Identifier(idValue);
        _location = new Location(locationValue);
        
        // Atribuir valores
        _name = name;
        _length = length;
        _depth = depth;
        _maxDraft = maxDraft;
        _availableVesselTypes = availableVesselTypes;
    }
    
    // Valida os parâmetros
    private bool IsValidParameters(string name, double length, double depth, double maxDraft, ICollection<IVesselType> vesselTypes)
    {
        // Validação para Name
        if (string.IsNullOrWhiteSpace(name) ||
            name.Length > 50 ||
            ContainsAny(name, ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"]))
            return false;

        // Validação de dimensões
        if (length <= 0) return false;
        if (depth <= 0) return false;
        if (maxDraft <= 0) return false;

        // Validação da coleção (deve ter "um ou mais")
        if (vesselTypes == null || !vesselTypes.Any())
            return false;
            
        return true;
    }
    
    // Método helper "ContainsAny"
    private bool ContainsAny(string stringToCheck, params string[] parameters)
    {
        return parameters.Any(parameter => stringToCheck.Contains(parameter));
    }

    // --- Métodos de Update ---

    public bool UpdateLocation(string locationValue)
    {
        try
        {
            _location = new Location(locationValue);
            return true;
        }
        catch (ArgumentException)
        {
            return false;
        }
    }

    public bool UpdateName(string name)
    {
        if (string.IsNullOrWhiteSpace(name) ||
            name.Length > 50 ||
            ContainsAny(name, ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"]))
            return false;

        _name = name;
        return true;
    }

    public bool UpdateDimensions(double length, double depth, double maxDraft)
    {
        if (length <= 0 || depth <= 0 || maxDraft <= 0)
            return false;

        _length = length;
        _depth = depth;
        _maxDraft = maxDraft;
        return true;
    }
    
    // Adiciona um tipo de navio à lista de tipos permitidos.
    public bool AddVesselType(IVesselType vesselType)
    {
        if (vesselType == null || _availableVesselTypes.Contains(vesselType))
        {
            return false; // Não adiciona nulos ou duplicados
        }
        _availableVesselTypes.Add(vesselType);
        return true;
    }
    
    // Remove um tipo de navio. Garante que a lista não fica vazia.
    public bool RemoveVesselType(IVesselType vesselType)
    {
        // Regra de negócio: "um ou mais"
        if (vesselType == null || !_availableVesselTypes.Contains(vesselType) || _availableVesselTypes.Count <= 1)
        {
            return false;
        }
        return _availableVesselTypes.Remove(vesselType);
    }


    // --- Implementação da ‘Interface’ IDock ---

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

    public IEnumerable<IVesselType> GetAvailableVesselTypes()
    {
        return this.AvailableVesselTypes.AsEnumerable();
    }
}