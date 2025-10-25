
namespace Domain.Model.ShippingAgent;

using Domain.Model.Shared;
using System;

public interface IRepresentative
{
	
	CitizenId GetId();
	string GetName();
	
	CitizenId GetCitizenId();
	Nationality GetNationality();
	Email GetEmail();
	Phone GetPhone();
}
