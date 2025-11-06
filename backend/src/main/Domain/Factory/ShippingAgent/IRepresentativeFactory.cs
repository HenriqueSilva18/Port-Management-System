namespace Domain.Factory.ShippingAgent;

using Domain.Model.ShippingAgent;
using Domain.Model.Shared; 


public interface IRepresentativeFactory
{
    
    Representative NewRepresentative(string name, string citizenIdValue, string nationalityValue, string emailValue, string phoneValue);
}
