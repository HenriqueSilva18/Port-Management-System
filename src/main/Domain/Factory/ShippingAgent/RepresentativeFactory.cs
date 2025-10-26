namespace Domain.Factory.ShippingAgent;

using Domain.Model.ShippingAgent;
using Domain.Model.Shared;


public class RepresentativeFactory : IRepresentativeFactory
{
    
    public Representative NewRepresentative(string name, string citizenIdValue, string nationalityValue, string emailValue, string phoneValue)
    {
       
        return new Representative(name, citizenIdValue, nationalityValue, emailValue, phoneValue);
    }
}
