using DataModel.Repository.Vessel;
using DataModel.UnitOfWork;
using Domain.IRepository.Vessel;

namespace DataModel.Mapper.Vessel;

using DataModel.Model.Vessel;      // Para aceder a VesselRecordDataModel
using Domain.Model.Vessel;      // Para aceder a VesselRecord, IVesselType
using Domain.Factory.Vessel;    // Para aceder a IVesselRecordFactory
using System.Collections.Generic;
using System.Linq;

// Mapper class to convert between VesselRecord (Domain) and VesselRecordDataModel (Data).
public class VesselRecordMapper
{
    private readonly IVesselRecordFactory _vesselRecordFactory;
    private readonly IVesselTypeRepository _vesselTypeRepository;
    
    public VesselRecordMapper(IVesselRecordFactory vesselRecordFactory, IVesselTypeRepository vesselTypeRepository)
    {
        _vesselRecordFactory = vesselRecordFactory;
        _vesselTypeRepository = vesselTypeRepository;
    }
    
    // Convert DataModel back to a Domain model.
    public VesselRecord ToDomain(VesselRecordDataModel vesselDM)
    {
        if (vesselDM == null)
        {
            return null;
        }

        if (vesselDM.VesselTypeName == null)
        {
            throw new InvalidOperationException("Vessel Record doesnt has vessel type.)");
        }
        if (vesselDM.IMO == null)
        {
            throw new InvalidOperationException("I.)");
        }
        if (vesselDM.Owner == null)
        {
            throw new InvalidOperationException("O.)");
        }
        if (vesselDM.Name == null)
        {
            throw new InvalidOperationException("N.)");
        }

        VesselType vesselTypeDomain = _vesselTypeRepository.GetByName(vesselDM.VesselTypeName);
        
        VesselRecord vesselRecordDomain = _vesselRecordFactory.NewVesselRecord(
            vesselDM.IMO, 
            vesselDM.Name, 
            vesselDM.Owner, 
            vesselTypeDomain
        );
        
        return vesselRecordDomain;
    }
    
    // Convert a list of DataModels to a list of Domain models.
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
    
    // Convert Domain model to DataModel.
    public VesselRecordDataModel ToDataModel(VesselRecord vesselRecord)
    {
        VesselRecordDataModel vesselRecordDataModel = new VesselRecordDataModel(vesselRecord);
        return vesselRecordDataModel;
    }
    
    // Update an existing DataModel instance with data from a Domain model.
    public bool UpdateDataModel(VesselRecordDataModel vesselRecordDataModel, VesselRecord vesselRecordDomain)
    {
        vesselRecordDataModel.Name = vesselRecordDomain.GetName();
        vesselRecordDataModel.Owner = vesselRecordDomain.GetOwner();
        
        vesselRecordDataModel.VesselTypeName = vesselRecordDomain.GetVesselType().GetName();

        return true;
    }
}