namespace Domain.Factory.ShippingAgent;

using Domain.Model.ShippingAgent;
using Domain.Model.Shared; // Para Identifier, TaxNumber, Address
using System.Collections.Generic;


public interface IOrganizationFactory
{
    
    Organization NewOrganization(string idValue, string legalName, string alternativeName, string taxNumberValue,
                                 Address address, ICollection<Representative> representatives);
}
