namespace DataModel.Mapper.Vessel;

using DataModel.Model.Vessel;
using Domain.Model.Vessel;
using Domain.Factory.Vessel;

// Mapper class to convert between VesselType (Domain) and VesselTypeDataModel (Data).
public class VesselTypeMapper
{
    private readonly IVesselTypeFactory _vesselTypeFactory;
    
    public VesselTypeMapper(IVesselTypeFactory vesselTypeFactory)
    {
        _vesselTypeFactory = vesselTypeFactory;
    }

    // Convert DataModel back to a Domain model.
    public VesselType ToDomain(VesselTypeDataModel dm)
    {
        // Use the factory to create the domain object.
        VesselType domain = _vesselTypeFactory.NewVesselType(
            dm.Name,
            dm.Description,
            dm.Capacity,
            dm.MaxRows,
            dm.MaxBays,
            dm.MaxTier
        );

        return domain;
    }

    // Convert a list of DataModels to a list of Domain models.
    public IEnumerable<VesselType> ToDomain(IEnumerable<VesselTypeDataModel> dms)
    {
        var domains = new List<VesselType>();
        foreach (var dm in dms)
        {
            domains.Add(ToDomain(dm));
        }
        return domains.AsEnumerable();
    }

    // Convert Domain model to DataModel.
    public VesselTypeDataModel ToDataModel(VesselType domain)
    {
        return new VesselTypeDataModel(domain);
    }

    // Update an existing DataModel instance with data from a Domain model.
    public void UpdateDataModel(VesselTypeDataModel dataModel, VesselType domain)
    {
        dataModel.Description = domain.Description;
        dataModel.Capacity = domain.Capacity;
        dataModel.MaxRows = domain.MaxRows;
        dataModel.MaxBays = domain.MaxBays;
        dataModel.MaxTier = domain.MaxTier;
    }
}