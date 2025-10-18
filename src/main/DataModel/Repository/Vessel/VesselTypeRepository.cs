using DataModel.Mapper.Vessel;
using DataModel.Model.Vessel;
using DataModel.Repository; // Para o AbsanteeContext
using Domain.IRepository;
using Domain.Model.Vessel;
using Microsoft.EntityFrameworkCore;

namespace DataModel.Repository.Vessel
{
    // Herda do GenericRepository e implementa a interface específica
    public class VesselTypeRepository : GenericRepository<VesselType>, IVesselTypeRepository
    {
        private readonly VesselTypeMapper _mapper;

        public VesselTypeRepository(AbsanteeContext context, VesselTypeMapper mapper) : base(context)
        {
            _mapper = mapper;
        }

        // Implementação do método da interface IVesselTypeRepository
        public async Task<VesselType?> GetByNameAsync(string name)
        {
            try
            {
                var dataModel = await _context.Set<VesselTypeDataModel>()
                                              .FindAsync(name); // FindAsync usa a Chave Primária
                
                return _mapper.ToDomain(dataModel);
            }
            catch
            {
                return null; // ou throw;
            }
        }
        
        // --- Implementação dos métodos do IGenericRepository ---
        // (Temos de os re-implementar para usar os Mappers)

        public new async Task AddAsync(VesselType entity)
        {
            var dataModel = _mapper.ToDataModel(entity);
            await _context.Set<VesselTypeDataModel>().AddAsync(dataModel);
            // NÃO chamamos SaveChangesAsync(), isso é trabalho da UnitOfWork
        }

        public new async Task<VesselType?> GetByIdAsync(object id)
        {
            // O ID é o nome (string)
            return await GetByNameAsync((string)id);
        }
    }
}