
namespace Application.DTO.ShippingAgent;

using Domain.Model.ShippingAgent;
using Domain.Model.Shared; // Para aceder aos VOs
using System.Collections.Generic;
using System.Linq;


public class OrganizationDTO
{
    
    public string Id { get; set; }

    
    public string LegalName { get; set; }

    
    public string AlternativeName { get; set; }

   
    public string TaxNumber { get; set; }

    
    public string Street { get; set; }
    public string City { get; set; }
    public string PostalCode { get; set; }
    public string Country { get; set; }

    
    public ICollection<RepresentativeDTO> Representatives { get; set; }

    
    public OrganizationDTO() {
        Representatives = new List<RepresentativeDTO>(); 
    }

    
    public OrganizationDTO(string id, string legalName, string alternativeName, string taxNumber,
                           string street, string city, string postalCode, string country,
                           ICollection<RepresentativeDTO> representatives)
    {
        Id = id;
        LegalName = legalName;
        AlternativeName = alternativeName;
        TaxNumber = taxNumber;
        Street = street;
        City = city;
        PostalCode = postalCode;
        Country = country;
        Representatives = representatives ?? new List<RepresentativeDTO>();
    }

    public static OrganizationDTO ToDTO(Organization organization)
    {
        if (organization == null) return null;

        var address = organization.GetAddress();

        return new OrganizationDTO {
            Id = organization.GetId().Value,
            LegalName = organization.GetLegalName(),
            AlternativeName = organization.GetAlternativeName(),
            TaxNumber = organization.GetTaxNumber().Value,
            Street = address.Street,
            City = address.City,
            PostalCode = address.PostalCode,
            Country = address.Country,
            
            Representatives = RepresentativeDTO.ToDTO(organization.GetRepresentatives()).ToList()
        };
    }

    
    public static IEnumerable<OrganizationDTO> ToDTO(IEnumerable<Organization> organizations)
    {
        return organizations.Select(ToDTO).ToList();
    }

    
    public static Organization ToDomain(OrganizationDTO dto, ICollection<Representative> representatives, string idValue)
    {
       
        var address = new Address(dto.Street, dto.City, dto.PostalCode, dto.Country);

        
        return new Organization(
            idValue,
            dto.LegalName,
            dto.AlternativeName,
            dto.TaxNumber,
            address,
            representatives 
        );
    }

    
    public static Organization UpdateToDomain(Organization organization, OrganizationDTO dto)
    {
        
        organization.UpdateNames(dto.LegalName, dto.AlternativeName);

        
        var newAddress = new Address(dto.Street, dto.City, dto.PostalCode, dto.Country);
        organization.UpdateAddress(newAddress);

        return organization;
    }
}
