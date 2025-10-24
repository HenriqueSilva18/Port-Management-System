namespace Domain.IRepository.Qualification
{
    using Domain.Model.Shared;
    using System.Collections.Generic;
    using System.Threading.Tasks;

    public interface IQualificationRepository
    {
        Task<Model.Qualification.Qualification> GetByCodeAsync(Identifier code);
        
        // NOVO MÉTODO ADICIONADO: Para obter várias qualificações por uma lista de códigos.
        Task<IEnumerable<Model.Qualification.Qualification>> GetByCodesAsync(IEnumerable<Identifier> codes);

        Task AddAsync(Model.Qualification.Qualification qualification);

        void Update(Model.Qualification.Qualification qualification);

        void Delete(Model.Qualification.Qualification qualification);

        Task<IEnumerable<Model.Qualification.Qualification>> GetAllAsync();
        
        Task<IEnumerable<Model.Qualification.Qualification>> GetFilteredAsync(string code, string name);

        Task<bool> ExistsByCodeAsync(Identifier code);

        Task<bool> ExistsByNameAsync(string name);

        Task<Identifier> GetLastQualificationIdAsync();
    }
}