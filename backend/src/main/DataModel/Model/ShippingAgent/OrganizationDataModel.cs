

namespace DataModel.Model.ShippingAgent
{
    public class OrganizationDataModel
    {
       
        public string TaxNumber { get; set; } = string.Empty;

        public string Identifier { get; set; } = string.Empty;
        public string LegalName { get; set; } = string.Empty;
        public string AlternativeName { get; set; } = string.Empty;

        public string Street { get; set; } = string.Empty;
        public string PostalCode { get; set; } = string.Empty;

        public Guid? AddressId { get; set; }                     
        public virtual AddressDataModel? Address { get; set; }   

        public virtual ICollection<RepresentativeDataModel> Representatives { get; set; }
            = new List<RepresentativeDataModel>();
    }
}
