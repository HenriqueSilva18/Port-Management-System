// ==========================================
// Domain.Model.ShippingAgent/Organization.cs
// (Raiz de agregado, formato dto/domínio igual aos teus exemplos)
// ==========================================
using System;

namespace Domain.Model.ShippingAgent
{
	public class Organization
	{
		// Identificação
		public string Identifier { get; private set; }       // ex.: código interno/externo
		public string TaxNumber { get; private set; }        // NIF/VAT (ID de negócio)

		// Nomes
		public string LegalName { get; private set; }
		public string AlternativeName { get; private set; }

		// Morada
		public string Street { get; private set; }
		public string PostalCode { get; private set; }

		private Organization() { } // EF

		public Organization(string identifier, string taxNumber, string legalName, string alternativeName, string street, string postalCode)
		{
			if (string.IsNullOrWhiteSpace(identifier)) throw new ArgumentException("Identifier is required", nameof(identifier));
			if (string.IsNullOrWhiteSpace(taxNumber)) throw new ArgumentException("TaxNumber is required", nameof(taxNumber));
			if (string.IsNullOrWhiteSpace(legalName)) throw new ArgumentException("LegalName is required", nameof(legalName));

			Identifier = identifier.Trim();
			TaxNumber = taxNumber.Trim();
			LegalName = legalName.Trim();
			AlternativeName = alternativeName ?? string.Empty;
			Street = street ?? string.Empty;
			PostalCode = postalCode ?? string.Empty;
		}
	}
}
