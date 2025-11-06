namespace DataModel.Mapper.ShippingAgent;

using DataModel.Model.ShippingAgent;   
using Domain.Model.ShippingAgent;      
using Domain.Model.Shared;             
using Domain.Factory.ShippingAgent;   
using System.Collections.Generic;
using System.Linq;
using System;

public class OrganizationMapper
{
    private readonly IOrganizationFactory _organizationFactory;
    private readonly RepresentativeMapper _representativeMapper;

    public OrganizationMapper(IOrganizationFactory organizationFactory, RepresentativeMapper representativeMapper)
    {
        _organizationFactory = organizationFactory;
        _representativeMapper = representativeMapper;
    }

    public Organization ToDomain(OrganizationDataModel orgDM)
    {
        if (orgDM == null) return null;

        if (orgDM.Address == null)
            throw new InvalidOperationException("OrganizationDataModel está sem o Address associado. (Faltou Include(o => o.Address)?)");

        var addressDomain = new Address(
            orgDM.Address.Street,
            orgDM.Address.City,
            orgDM.Address.PostalCode,
            orgDM.Address.Country
        );

        if (orgDM.Representatives == null)
            throw new InvalidOperationException("OrganizationDataModel está sem a coleção Representatives. (Faltou Include(o => o.Representatives)?)");

        ICollection<Representative> reps = orgDM.Representatives
            .Select(repDM => _representativeMapper.ToDomain(repDM))
            .ToList();

        
        var orgDomain = _organizationFactory.NewOrganization(
            orgDM.Identifier,            
            orgDM.LegalName,
            orgDM.AlternativeName,
            orgDM.TaxNumber,
            addressDomain,
            reps
        );

        return orgDomain;
    }

    public IEnumerable<Organization> ToDomain(IEnumerable<OrganizationDataModel> orgDMs)
        => orgDMs.Select(ToDomain).ToList();

    public OrganizationDataModel ToDataModel(Organization organization)
    {
        
        var addr = new AddressDataModel
        {
            Id = Guid.NewGuid(),
            Street = organization.GetAddress().Street,
            City = organization.GetAddress().City,
            PostalCode = organization.GetAddress().PostalCode,
            Country = organization.GetAddress().Country
        };

        var dm = new OrganizationDataModel
        {
            Identifier     = organization.GetId().Value,          
            LegalName      = organization.GetLegalName(),
            AlternativeName= organization.GetAlternativeName(),
            TaxNumber      = organization.GetTaxNumber().Value,
            Street         = organization.GetAddress().Street,     
            PostalCode     = organization.GetAddress().PostalCode,
            Address        = addr,
            AddressId      = addr.Id,
            Representatives = new List<RepresentativeDataModel>()
        };

        return dm;
    }

    public bool UpdateDataModel(OrganizationDataModel orgDataModel, Organization orgDomain)
    {
        orgDataModel.LegalName       = orgDomain.GetLegalName();
        orgDataModel.AlternativeName = orgDomain.GetAlternativeName();
        orgDataModel.TaxNumber       = orgDomain.GetTaxNumber().Value;

        var dAddr = orgDomain.GetAddress();
        if (orgDataModel.Address == null)
            throw new InvalidOperationException("Cannot update AddressDataModel because it was not loaded.");

        orgDataModel.Address.Street     = dAddr.Street;
        orgDataModel.Address.City       = dAddr.City;
        orgDataModel.Address.PostalCode = dAddr.PostalCode;
        orgDataModel.Address.Country    = dAddr.Country;

        
        return true;
    }
}
