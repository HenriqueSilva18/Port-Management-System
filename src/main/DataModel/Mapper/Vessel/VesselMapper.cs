using DataModel.Model.Vessel;
using Domain.Factory;
using Domain.Model.Vessel;

namespace DataModel.Mapper.Vessel
{
    public class VesselMapper
    {
        private readonly IVesselFactory _factory;

        // Recebe a Factory, tal como o ColaboratorMapper
        public VesselMapper(IVesselFactory factory)
        {
            _factory = factory;
        }

        public Domain.Model.Vessel.Vessel ToDomain(VesselDataModel dataModel)
        {
            if (dataModel == null) return null;

            // 1. Recria o Objeto de Valor IMO
            IMO imo = new IMO(dataModel.Id);

            // 2. Usa a factory para criar o objeto de domínio
            var domain = _factory.NewVessel(
                imo,
                dataModel.Name,
                dataModel.Length,
                dataModel.Width,
                dataModel.VesselTypeName
            );

            return domain;
        }

        public IEnumerable<Domain.Model.Vessel.Vessel> ToDomain(IEnumerable<VesselDataModel> dataModels)
        {
            var domains = new List<Domain.Model.Vessel.Vessel>();
            foreach (var dm in dataModels)
            {
                domains.Add(ToDomain(dm));
            }
            return domains;
        }

        public VesselDataModel ToDataModel(Domain.Model.Vessel.Vessel domain)
        {
            if (domain == null) return null;
            return new VesselDataModel(domain);
        }
    }
}