namespace Domain.Model.ShippingAgent;

using Domain.Model.Shared;
using System.Collections.Generic;

public interface IOrganization
{
    Identifier GetId();
    string GetLegalName();
    string GetAlternativeName();
    TaxNumber GetTaxNumber();
    Address GetAddress();
    IEnumerable<Representative> GetRepresentatives();
}
