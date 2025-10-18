namespace DataModel.Mapper.Vessel;

using DataModel.Model.Vessel;      // Para aceder a VesselRecordDataModel
using Domain.Model.Vessel;      // Para aceder a VesselRecord, IVesselType
using Domain.Factory.Vessel;    // Para aceder a IVesselRecordFactory
using System.Collections.Generic;
using System.Linq;

public class VesselRecordMapper
{
    private readonly IVesselRecordFactory _vesselRecordFactory;
    private readonly VesselTypeMapper _vesselTypeMapper;
    
    public VesselRecordMapper(IVesselRecordFactory vesselRecordFactory, VesselTypeMapper vesselTypeMapper)
    {
        _vesselRecordFactory = vesselRecordFactory;
        _vesselTypeMapper = vesselTypeMapper;
    }
    
    public VesselRecord ToDomain(VesselRecordDataModel vesselDM)
    {
        if (vesselDM == null)
        {
            return null;
        }
        
        if (vesselDM.VesselType == null)
        {
            throw new InvalidOperationException("VesselRecordDataModel está sem o VesselType associado. (Esqueceu-se de fazer .Include()?)");
        }
        IVesselType vesselTypeDomain = _vesselTypeMapper.ToDomain(vesselDM.VesselType);
        
        VesselRecord vesselRecordDomain = _vesselRecordFactory.NewVesselRecord(
            vesselDM.IMO, 
            vesselDM.Name, 
            vesselDM.Owner, 
            vesselTypeDomain
        );
        
        return vesselRecordDomain;
    }
    
    public IEnumerable<VesselRecord> ToDomain(IEnumerable<VesselRecordDataModel> vesselRecordsDataModel)
    {
        List<VesselRecord> vesselRecordsDomain = new List<VesselRecord>();

        foreach(VesselRecordDataModel vesselRecordDataModel in vesselRecordsDataModel)
        {
            VesselRecord vesselRecordDomain = ToDomain(vesselRecordDataModel);
            vesselRecordsDomain.Add(vesselRecordDomain);
        }

        return vesselRecordsDomain.AsEnumerable();
    }
    
    public VesselRecordDataModel ToDataModel(VesselRecord vesselRecord)
    {
        VesselRecordDataModel vesselRecordDataModel = new VesselRecordDataModel(vesselRecord);
        return vesselRecordDataModel;
    }
    
    public bool UpdateDataModel(VesselRecordDataModel vesselRecordDataModel, VesselRecord vesselRecordDomain)
    {
        vesselRecordDataModel.Name = vesselRecordDomain.GetName();
        vesselRecordDataModel.Owner = vesselRecordDomain.GetOwner();
        
        vesselRecordDataModel.VesselTypeName = vesselRecordDomain.GetVesselType().GetName();

        return true;
    }
}