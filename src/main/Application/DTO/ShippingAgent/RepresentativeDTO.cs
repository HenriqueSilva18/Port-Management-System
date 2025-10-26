namespace Application.DTO.ShippingAgent;

using Domain.Model.ShippingAgent;
using Domain.Model.Shared; // Para aceder aos VOs
using System.Collections.Generic;
using System.Linq;


public class RepresentativeDTO
{
    
    public string CitizenId { get; set; }

    
    public string Name { get; set; }

   
    public string Nationality { get; set; }

    
    public string Email { get; set; }

    public string Phone { get; set; }

    
    public RepresentativeDTO() { }

    
    public RepresentativeDTO(string citizenId, string name, string nationality, string email, string phone)
    {
        CitizenId = citizenId;
        Name = name;
        Nationality = nationality;
        Email = email;
        Phone = phone;
    }

    
    public static RepresentativeDTO ToDTO(Representative representative)
    {
        if (representative == null) return null;

        return new RepresentativeDTO(
            representative.GetId().Value,
            representative.GetName(),
            representative.GetNationality().Value,
            representative.GetEmail().Value,
            representative.GetPhone().Value
        );
    }

   
    public static IEnumerable<RepresentativeDTO> ToDTO(IEnumerable<Representative> representatives)
    {
        return representatives.Select(ToDTO).ToList();
    }

    public static Representative ToDomain(RepresentativeDTO dto)
    {
        
        return new Representative(
            dto.Name,
            dto.CitizenId,
            dto.Nationality,
            dto.Email,
            dto.Phone
        );
    }

     
    public static Representative UpdateToDomain(Representative representative, RepresentativeDTO dto)
    {
        
        representative.UpdateContact(dto.Email, dto.Phone);
        return representative;
    }
}

