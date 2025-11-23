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
        Task<StaffMember?> GetByNumberAsync(Identifier mecanographicNumber, bool includeOperationalWindows = false);
        Task<IEnumerable<StaffMember>> GetAllAsync(bool includeOperationalWindows = false);
        Task<IEnumerable<StaffMember>> GetFilteredAsync(string number, string name, string status, string qualificationCode, bool includeOperationalWindows = false);

        // Existence
        Task<bool> ExistsByNumberAsync(Identifier mecanographicNumber);
    }
}