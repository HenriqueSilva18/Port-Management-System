using Domain.Model.Shared;

namespace Domain.IRepository.Qualification
{
    public interface IQualificationRepository
    {
        Task<Model.Qualification.Qualification> GetByCodeAsync(Identifier code);

        Task AddAsync(Model.Qualification.Qualification qualification);

        void Update(Model.Qualification.Qualification qualification);

        // Added Delete, following the pattern implied by StorageAreaService
        void Delete(Model.Qualification.Qualification qualification);

        Task<IEnumerable<Model.Qualification.Qualification>> GetFilteredAsync(string code, string name);

        Task<bool> ExistsByCodeAsync(Identifier code);

        Task<bool> ExistsByNameAsync(string name);

        // Get next ID
        Task<Identifier> GetLastQualificationIdAsync();
        
        //Task<bool> IsQualificationInUseAsync(Identifier code);
    }
}