using Domain.Model.HumanResource;
using Domain.Model.Shared;
using System.Collections.Generic;
using System.Threading.Tasks;

namespace Domain.IRepository.HumanResource
{
    public interface IStaffMemberRepository
    {
        // CRUD
        Task AddAsync(StaffMember staff);
        Task Update(StaffMember staff);
        Task Delete(StaffMember staff);

        // Reads
        Task<StaffMember?> GetByNumberAsync(Identifier mecanographicNumber);
        Task<IEnumerable<StaffMember>> GetAllAsync();
        Task<IEnumerable<StaffMember>> GetFilteredAsync(string number, string name, string status);

        // Existence
        Task<bool> ExistsByNumberAsync(Identifier mecanographicNumber);
    }
}