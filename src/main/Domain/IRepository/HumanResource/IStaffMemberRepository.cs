namespace Domain.IRepository.HumanResource
{
    using Domain.Model.HumanResource;
    using System.Collections.Generic;
    using System.Threading.Tasks;

    // Assumindo que IGenericRepository<StaffMember> define:
    // Task AddAsync(StaffMember entity);
    // void Update(StaffMember entity);
    // void Delete(StaffMember entity);
    // Task<IEnumerable<StaffMember>> GetAllAsync();
    public interface IStaffMemberRepository // : IGenericRepository<StaffMember> // (Mantendo a sua estrutura original)
    {
        // ------------------ CRUD Base ------------------
        
        Task AddAsync(StaffMember staff);
        
        void Update(StaffMember staff);
        
        void Delete(StaffMember staff);

        // ------------------ Query Methods ------------------

        /// <summary>
        /// Obtém um StaffMember pelo seu número mecanográfico.
        /// </summary>
        Task<StaffMember?> GetByNumberAsync(string mecanographicNumber);

        /// <summary>
        /// Verifica a existência de um StaffMember pelo número mecanográfico.
        /// </summary>
        Task<bool> ExistsByNumberAsync(string mecanographicNumber);
        
        /// <summary>
        /// Obtém uma coleção de StaffMembers com base nos critérios de filtragem.
        /// </summary>
        Task<IEnumerable<StaffMember>> GetFilteredAsync(string number, string name, string status);
    }
}