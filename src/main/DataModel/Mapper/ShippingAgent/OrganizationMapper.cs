namespace DataModel.Mapper.ShippingAgent;

using DataModel.Model.ShippingAgent;   // OrganizationDataModel, RepresentativeDataModel, AddressDataModel
using Domain.Model.ShippingAgent;      // Organization, Representative
using Domain.Model.Shared;             // Address VO
using Domain.Factory.ShippingAgent;    // IOrganizationFactory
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

        // Alinhado ao teu modelo: usa Identifier (não existe Id na classe)
        var orgDomain = _organizationFactory.NewOrganization(
            orgDM.Identifier,            // <— era orgDM.Id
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
        // Mapeamento manual (não há construtor OrganizationDataModel(Organization))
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
            Identifier     = organization.GetId().Value,          // <— usa o Identifier do domínio
            LegalName      = organization.GetLegalName(),
            AlternativeName= organization.GetAlternativeName(),
            TaxNumber      = organization.GetTaxNumber().Value,
            Street         = organization.GetAddress().Street,     // mantém espelhado
            PostalCode     = organization.GetAddress().PostalCode, // mantém espelhado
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

        // Representatives sincronizados no repositório
        return true;
    }
}
