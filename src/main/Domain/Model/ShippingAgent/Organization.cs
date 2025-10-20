namespace Domain.Model.ShippingAgent;

using Domain.Model.Shared;
using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Linq;

public class Organization : IOrganization
{
	[Key]
	private Identifier _id;
	public Identifier Id => _id;

	private string _legalName;
	public string LegalName => _legalName;

	private string _alternativeName;
	public string AlternativeName => _alternativeName;

	private TaxNumber _taxNumber;
	public TaxNumber TaxNumber => _taxNumber;

	private Address _address;
	public Address Address => _address;

	private List<Representative> _representatives;
	public IEnumerable<Representative> Representatives => _representatives.AsReadOnly();

	private Organization()
	{
		_representatives = new List<Representative>();
	}

	public Organization(string idValue, string legalName, string alternativeName, string taxNumberValue,
						Address address, ICollection<Representative> representatives)
	{
		if (!IsValidName(legalName, "Legal Name") || !IsValidName(alternativeName, "Alternative Name"))
		{
			throw new ArgumentException("Invalid Organization name(s).");
		}
		if (string.IsNullOrWhiteSpace(idValue) || !idValue.StartsWith("ORG"))
		{
			throw new ArgumentException("Organization ID must start with 'ORG'.", nameof(idValue));
		}
		if (representatives == null || !representatives.Any())
		{
			throw new ArgumentException("Organization must have at least one representative.", nameof(representatives));
		}
		// Verifica duplicados usando o CitizenId (comparação de VOs)
		if (representatives.GroupBy(r => r.CitizenId).Any(g => g.Count() > 1))
		{
			throw new ArgumentException("Duplicate representatives detected based on Citizen ID.", nameof(representatives));
		}

		_id = new Identifier(idValue);
		_taxNumber = new TaxNumber(taxNumberValue);
		_legalName = legalName;
		_alternativeName = alternativeName;
		_address = address ?? throw new ArgumentNullException(nameof(address));
		_representatives = new List<Representative>(representatives);
	}

	private static bool IsValidName(string name, string fieldName)
	{
		if (string.IsNullOrWhiteSpace(name) || name.Length > 100)
		{
			Console.WriteLine($"{fieldName} validation failed: '{name}'");
			return false;
		}
		return true;
	}

	// --- Métodos de gestão ---

	public bool AddRepresentative(Representative representative)
	{
		// Usa a comparação do CitizenId VO
		if (representative == null || _representatives.Any(r => r.CitizenId == representative.CitizenId))
		{
			return false; // Não pode adicionar nulo ou duplicado por CitizenId
		}
		_representatives.Add(representative);
		return true;
	}

	public bool RemoveRepresentative(CitizenId representativeCitizenId) // Parâmetro alterado para CitizenId
	{
		if (_representatives.Count <= 1)
		{
			return false; // Não pode remover o último
		}
		// Usa a comparação do CitizenId VO
		var representativeToRemove = _representatives.FirstOrDefault(r => r.CitizenId == representativeCitizenId);
		if (representativeToRemove != null)
		{
			return _representatives.Remove(representativeToRemove);
		}
		return false; // Não encontrado
	}

	public bool UpdateAddress(Address newAddress)
	{
		if (newAddress == null) return false;
		_address = newAddress;
		return true;
	}

	public bool UpdateNames(string legalName, string alternativeName)
	{
		if (!IsValidName(legalName, "Legal Name") || !IsValidName(alternativeName, "Alternative Name")) return false;
		_legalName = legalName;
		_alternativeName = alternativeName;
		return true;
	}

	// --- Implementação da Interface ---
	public Identifier GetId() => this.Id;
	public string GetLegalName() => this.LegalName;
	public string GetAlternativeName() => this.AlternativeName;
	public TaxNumber GetTaxNumber() => this.TaxNumber;
	public Address GetAddress() => this.Address;
	public IEnumerable<Representative> GetRepresentatives() => this.Representatives;

	// --- Igualdade (Aggregate Root) ---
	public override bool Equals(object? obj)
	{
		if (obj == null || GetType() != obj.GetType()) return false;
		Organization other = (Organization)obj;
		return this.Id == other.Id; // Compara Identifiers da Organização
	}
	public override int GetHashCode() => this.Id.GetHashCode(); // Usa HashCode do Identifier da Organização
}
