using DataModel.Model.Vessel;
using Domain.Factory;
using Domain.Model.Vessel;

namespace DataModel.Mapper.Vessel
{
    public class VesselTypeMapper
    {
        private readonly IVesselTypeFactory _factory;

        // Recebe a Factory, tal como o ColaboratorMapper
        public VesselTypeMapper(IVesselTypeFactory factory)
        {
            _factory = factory;
        }

        public VesselType ToDomain(VesselTypeDataModel dataModel)
        {
            if (dataModel == null) return null;
            
            // Usa a factory para criar o objeto de domínio
            var domain = _factory.NewVesselType(dataModel.Name, dataModel.Description);
            
            // (Não é preciso setar ID, pois o Name JÁ É o ID)
            return domain;
        }

        public IEnumerable<VesselType> ToDomain(IEnumerable<VesselTypeDataModel> dataModels)
        {
            var domains = new List<VesselType>();
            foreach (var dm in dataModels)
            {
                domains.Add(ToDomain(dm));
            }
            return domains;
        }

        public VesselTypeDataModel ToDataModel(VesselType domain)
        {
            if (domain == null) return null;
            return new VesselTypeDataModel(domain);
        }
    }
}