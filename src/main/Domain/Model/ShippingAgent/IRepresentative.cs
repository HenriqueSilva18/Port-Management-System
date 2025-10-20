
namespace Domain.Model.ShippingAgent;

using Domain.Model.Shared;
using System;

public interface IRepresentative
{
	// O CitizenId agora atua como o identificador principal.
	CitizenId GetId();
	string GetName();
	// GetCitizenId() é redundante agora, mas mantemos por consistência
	CitizenId GetCitizenId();
	Nationality GetNationality();
	Email GetEmail();
	Phone GetPhone();
}
