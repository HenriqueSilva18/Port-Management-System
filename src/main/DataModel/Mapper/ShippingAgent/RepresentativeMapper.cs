namespace DataModel.Mapper.ShippingAgent;

using DataModel.Model.ShippingAgent; 
using Domain.Model.ShippingAgent;  
using Domain.Factory.ShippingAgent; 
using System.Collections.Generic;
using System.Linq;


public class RepresentativeMapper
{
    private readonly IRepresentativeFactory _representativeFactory;

    public RepresentativeMapper(IRepresentativeFactory representativeFactory)
    {
        _representativeFactory = representativeFactory;
    }

    public Representative ToDomain(RepresentativeDataModel repDM)
    {
        if (repDM == null) return null;

     
        Representative repDomain = _representativeFactory.NewRepresentative(
            repDM.Name,
            repDM.CitizenId, 
            repDM.Nationality,
            repDM.Email,
            repDM.Phone
        );
        

        return repDomain;
    }

   
    public IEnumerable<Representative> ToDomain(IEnumerable<RepresentativeDataModel> repDMs)
    {
        return repDMs.Select(dm => ToDomain(dm)).ToList();
    }

    public RepresentativeDataModel ToDataModel(Representative representative)
    {
       
        RepresentativeDataModel repDataModel = new RepresentativeDataModel(representative);
        return repDataModel;
    }

   
    public bool UpdateDataModel(RepresentativeDataModel repDataModel, Representative repDomain)
    {
       
        repDataModel.Email = repDomain.GetEmail().Value;
        repDataModel.Phone = repDomain.GetPhone().Value;
        repDataModel.Name = repDomain.GetName();
        repDataModel.Nationality = repDomain.GetNationality().Value; 
        

        return true;
    }
}
