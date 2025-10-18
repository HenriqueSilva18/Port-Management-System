namespace DataModel.Mapper.Vessel;

using DataModel.Model.Vessel;
using Domain.Model.Vessel;
using Domain.Factory.Vessel;
using System.Collections.Generic;
using System.Linq;

public class VesselTypeMapper
{
    private IVesselTypeFactory _vesselTypeFactory;
    
    public VesselTypeMapper(IVesselTypeFactory vesselTypeFactory)
    {
        _vesselTypeFactory = vesselTypeFactory;
    }
    
    public VesselType ToDomain(VesselTypeDataModel vesselDM)
    {

        VesselType vesselTypeDomain = _vesselTypeFactory.NewVesselType(
            vesselDM.Name, 
            vesselDM.Description, 
            vesselDM.Capacity, 
            vesselDM.MaxRows, 
            vesselDM.MaxBays, 
            vesselDM.MaxTier
        );

        return vesselTypeDomain;
    }
    
    public IEnumerable<VesselType> ToDomain(IEnumerable<VesselTypeDataModel> vesselTypesDataModel)
    {
        List<VesselType> vesselTypesDomain = new List<VesselType>();

        foreach(VesselTypeDataModel vesselTypeDataModel in vesselTypesDataModel)
        {
            VesselType vesselTypeDomain = ToDomain(vesselTypeDataModel);
            vesselTypesDomain.Add(vesselTypeDomain);
        }

        return vesselTypesDomain.AsEnumerable();
    }
    
    public VesselTypeDataModel ToDataModel(VesselType vesselType)
    {
        VesselTypeDataModel vesselTypeDataModel = new VesselTypeDataModel(vesselType);
        return vesselTypeDataModel;
    }
    
    public bool UpdateDataModel(VesselTypeDataModel vesselTypeDataModel, VesselType vesselTypeDomain)
    {
        vesselTypeDataModel.Description = vesselTypeDomain.GetDescription();
        vesselTypeDataModel.Capacity = vesselTypeDomain.GetCapacity();
        vesselTypeDataModel.MaxRows = vesselTypeDomain.GetMaxRows();
        vesselTypeDataModel.MaxBays = vesselTypeDomain.GetMaxBays();
        vesselTypeDataModel.MaxTier = vesselTypeDomain.GetMaxTier();

        return true;
    }
}