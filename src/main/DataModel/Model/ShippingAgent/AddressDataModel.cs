// DataModel/Model/ShippingAgent/AddressDataModel.cs
using System;

namespace DataModel.Model.ShippingAgent
{
    public class AddressDataModel
    {
        public Guid Id { get; set; }            // PK
        public string Street { get; set; } = string.Empty;
        public string City { get; set; } = string.Empty;
        public string PostalCode { get; set; } = string.Empty;
        public string Country { get; set; } = string.Empty;
    }
}
