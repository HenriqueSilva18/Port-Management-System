// ==========================================
// Domain.Model.ShippingAgent/Representative.cs
// ==========================================
using System;

namespace Domain.Model.ShippingAgent
{
	public class Representative
	{
		public Guid Id { get; private set; } // PK técnica
		public string Name { get; private set; }
		public string CitizenID { get; private set; }
		public string Nationality { get; private set; }
		public string Email { get; private set; }
		public string Phone { get; private set; }

		public string OrganizationTaxNumber { get; private set; } // cada rep pertence a 1 org
		public bool IsActive { get; private set; }

		private Representative() { } // EF

		public Representative(Guid id, string name, string citizenId, string nationality, string email, string phone, string organizationTaxNumber, bool isActive)
		{
			Id = id == Guid.Empty ? Guid.NewGuid() : id;
			Name = name ?? string.Empty;
			CitizenID = citizenId ?? string.Empty;
			Nationality = nationality ?? string.Empty;
			Email = email ?? string.Empty;
			Phone = phone ?? string.Empty;
			OrganizationTaxNumber = organizationTaxNumber ?? string.Empty;
			IsActive = isActive;
		}

		// Gestão (US 2.2.6)
		public void Update(string name, string nationality, string email, string phone)
		{
			Name = name ?? Name;
			Nationality = nationality ?? Nationality;
			Email = email ?? Email;
			Phone = phone ?? Phone;
		}

		public void Deactivate() => IsActive = false;
	}
}
