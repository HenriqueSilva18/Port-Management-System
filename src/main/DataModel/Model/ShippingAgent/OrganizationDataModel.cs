// DataModel/Model/ShippingAgent/OrganizationDataModel.cs
using System;
using System.Collections.Generic;

namespace DataModel.Model.ShippingAgent
{
    public class OrganizationDataModel
    {
        // Chave (usa a que já tinhas; aqui uso TaxNumber como PK)
        public string TaxNumber { get; set; } = string.Empty;

        public string Identifier { get; set; } = string.Empty;
        public string LegalName { get; set; } = string.Empty;
        public string AlternativeName { get; set; } = string.Empty;

        // Campos “flat” continuam (usados pelo domínio e por compatibilidade)
        public string Street { get; set; } = string.Empty;
        public string PostalCode { get; set; } = string.Empty;

        // 1:1 Address — FK explícita
        public Guid? AddressId { get; set; }                     // <- FK
        public virtual AddressDataModel? Address { get; set; }   // <- navegação

        public virtual ICollection<RepresentativeDataModel> Representatives { get; set; }
            = new List<RepresentativeDataModel>();
    }
}
