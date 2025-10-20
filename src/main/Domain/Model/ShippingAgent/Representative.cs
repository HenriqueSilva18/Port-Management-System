namespace Domain.Model.ShippingAgent;

using Domain.Model.Shared;
using System;
using System.ComponentModel.DataAnnotations;
using System.Linq;

public class Representative : IRepresentative
{
	/**
     * Identificador civil do representante (Value Object).
     * Atua como a chave primária ([Key]) desta entidade.
     */
	[Key]
	private CitizenId _citizenId;
	public CitizenId CitizenId => _citizenId;

	private string _name;
	public string Name => _name;

	private Nationality _nationality;
	public Nationality Nationality => _nationality;

	private Email _email;
	public Email Email => _email;

	private Phone _phone;
	public Phone Phone => _phone;

	private Representative() { } // EF Core

	/**
     * Construtor público.
     * @param name Nome completo.
     * @param citizenIdValue Número de identificação civil (será a chave).
     * @param nationalityValue Nacionalidade.
     * @param emailValue Endereço de email.
     * @param phoneValue Número de telefone.
     */
	public Representative(string name, string citizenIdValue, string nationalityValue, string emailValue, string phoneValue)
	{
		// 1. Validar nome
		if (!IsValidName(name))
		{
			throw new ArgumentException("Invalid Representative name.", nameof(name));
		}

		// 2. Criar VOs (eles validam-se a si próprios)
		// O CitizenId é criado primeiro pois é a chave
		_citizenId = new CitizenId(citizenIdValue);
		_nationality = new Nationality(nationalityValue);
		_email = new Email(emailValue);
		_phone = new Phone(phoneValue);

		// 3. Atribuir nome
		_name = name;
	}

	private static bool IsValidName(string name)
	{
		return !(string.IsNullOrWhiteSpace(name) ||
				 name.Length > 100 ||
				 ContainsAny(name, ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"]));
	}

	private static bool ContainsAny(string stringToCheck, params string[] parameters)
	{
		return parameters.Any(parameter => stringToCheck.Contains(parameter));
	}

	public bool UpdateContact(string emailValue, string phoneValue)
	{
		try
		{
			_email = new Email(emailValue);
			_phone = new Phone(phoneValue);
			return true;
		}
		catch (ArgumentException) { return false; }
	}

	// --- Interface Implementation ---
	// GetId agora retorna o CitizenId
	public CitizenId GetId() => this.CitizenId;
	public string GetName() => this.Name;
	public CitizenId GetCitizenId() => this.CitizenId; // Mantido por consistência se necessário
	public Nationality GetNationality() => this.Nationality;
	public Email GetEmail() => this.Email;
	public Phone GetPhone() => this.Phone;

	// --- Entity Equality (based on CitizenId) ---
	public override bool Equals(object? obj)
	{
		if (obj == null || GetType() != obj.GetType()) return false;
		Representative other = (Representative)obj;
		// Compara usando o Value Object CitizenId
		return this.CitizenId == other.CitizenId;
	}
	public override int GetHashCode() => this.CitizenId.GetHashCode(); // Usa o HashCode do CitizenId
}
