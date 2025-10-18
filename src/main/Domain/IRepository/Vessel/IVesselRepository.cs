using Domain.Model.Vessel; // Para aceder às classes Vessel e IMO

namespace Domain.IRepository
{
    /// <summary>
    /// Contrato do Repositório para o Agregado Vessel.
    /// Herda os métodos comuns (Add, GetById, etc.) do IGenericRepository.
    /// </summary>
    public interface IVesselRepository : IGenericRepository<Vessel>
    {
        // --- Métodos Específicos para Vessel ---

        /// <summary>
        /// Encontra um navio (Vessel) através do seu número IMO.
        /// </summary>
        /// <param name="imo">O objeto de valor IMO a procurar.</param>
        /// <returns>O Agregado Vessel ou null se não for encontrado.</returns>
        Task<Vessel?> GetByImoAsync(IMO imo);

        // Pode adicionar mais métodos aqui no futuro, por exemplo:
        // Task<IEnumerable<Vessel>> GetByVesselTypeNameAsync(string vesselTypeName);
    }
}