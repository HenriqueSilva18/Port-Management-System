namespace DataModel.Model.ShippingAgent;

using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using Domain.Model.ShippingAgent; 
using Domain.Model.Shared;     

public class RepresentativeDataModel
{
  
    [Key]
    public string CitizenId { get; set; }

    
    public string Name { get; set; }

    
    public string Nationality { get; set; }

    
    public string Email { get; set; }

    public string Phone { get; set; }

   
    public string OrganizationId { get; set; }

   
    [ForeignKey("OrganizationId")]
    public OrganizationDataModel Organization { get; set; }

    
    public RepresentativeDataModel() { }

   
    public RepresentativeDataModel(Representative representative)
    {
       
        CitizenId = representative.GetId().Value; 
        Nationality = representative.GetNationality().Value;
        Email = representative.GetEmail().Value;
        Phone = representative.GetPhone().Value;
        Name = representative.GetName();

        
    }
}
