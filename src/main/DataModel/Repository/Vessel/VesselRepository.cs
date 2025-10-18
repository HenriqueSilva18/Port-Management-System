using DataModel.Mapper.Vessel;
using DataModel.Model.Vessel;
using DataModel.Repository; // Para o AbsanteeContext
using Domain.IRepository;
using Domain.Model.Vessel;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.ChangeTracking;

namespace DataModel.Repository.Vessel
{
    public class VesselRepository : GenericRepository<Domain.Model.Vessel.Vessel>, IVesselRepository
    {
        private readonly VesselMapper _mapper;

        public VesselRepository(AbsanteeContext context, VesselMapper mapper) : base(context)
        {
            _mapper = mapper;
        }

        // Implementação do método da interface IVesselRepository
        public async Task<Domain.Model.Vessel.Vessel?> GetByImoAsync(IMO imo)
        {
            try
            {
                // O ID na BD é a string do IMO
                var dataModel = await _context.Set<VesselDataModel>()
                                              .FindAsync(imo.Value); // FindAsync usa a Chave Primária
                
                return _mapper.ToDomain(dataModel);
            }
            catch
            {
                return null; // ou throw;
            }
        }

        // --- Implementação dos métodos do IGenericRepository ---
        // (Temos de os re-implementar para usar os Mappers)

        public new async Task AddAsync(Domain.Model.Vessel.Vessel entity)
        {
            var dataModel = _mapper.ToDataModel(entity);
            await _context.Set<VesselDataModel>().AddAsync(dataModel);
            // NÃO chamamos SaveChangesAsync(), isso é trabalho da UnitOfWork
        }

        public new async Task<Domain.Model.Vessel.Vessel?> GetByIdAsync(object id)
        {
            // Converte o 'object id' para um IMO
            IMO imo;
            if (id is IMO)
            {
                imo = (IMO)id;
            }
            else
            {
                imo = new IMO(id.ToString());
            }
            
            return await GetByImoAsync(imo);
        }
    }
}