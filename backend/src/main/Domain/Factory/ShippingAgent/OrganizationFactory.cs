namespace Domain.Factory.ShippingAgent;

using Domain.Model.ShippingAgent;
using Domain.Model.Shared;
using System.Collections.Generic;


public class OrganizationFactory : IOrganizationFactory
{
   
    public Organization NewOrganization(string idValue, string legalName, string alternativeName, string taxNumberValue,
                                        Address address, ICollection<Representative> representatives)
    {
        
        return new Organization(idValue, legalName, alternativeName, taxNumberValue, address, representatives);
    }
}
