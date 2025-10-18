using Domain.Model.Vessel; // Para aceder à classe VesselType

namespace Domain.IRepository
{
    /// <summary>
    /// Contrato do Repositório para o Agregado VesselType.
    /// Herda os métodos comuns (Add, GetById, etc.) do IGenericRepository.
    /// </summary>
    public interface IVesselTypeRepository : IGenericRepository<VesselType>
    {
        // --- Métodos Específicos para VesselType ---

        /// <summary>
        /// Encontra um tipo de navio (VesselType) através do seu Nome (que é o ID).
        /// </summary>
        /// <param name="name">O nome (ID) a procurar.</param>
        /// <returns>O Agregado VesselType ou null se não for encontrado.</returns>
        Task<VesselType?> GetByNameAsync(string name);
    }
}