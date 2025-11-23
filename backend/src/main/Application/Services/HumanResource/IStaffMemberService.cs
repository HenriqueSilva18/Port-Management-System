namespace Application.Services.HumanResource
{
    using Application.DTO.Qualification;
    using Application.DTO.HumanResource;
    using System.Collections.Generic;
    using System.Threading.Tasks;

    public interface IStaffMemberService
    {
       
        Task<StaffMemberDTO> CreateStaffMemberAsync(StaffMemberDTO staffMemberDTO);
        
        Task<StaffMemberDTO?> GetByNumberAsync(string mecanographicNumber);
        
        Task<List<StaffMemberDTO>> GetAllAsync();

      
        Task<IEnumerable<StaffMemberDTO>> GetStaffMembersAsync(string number, string name, string status, string qualification);
        
       
        Task<StaffMemberDTO?> UpdateStaffMemberAsync(string mecanographicNumber, StaffMemberDTO staffMemberDTO);

       
        Task<bool> DeleteStaffMemberAsync(string mecanographicNumber);

        
        Task<StaffMemberDTO?> AddQualificationToStaffMemberAsync(string mecanographicNumber, string qualificationCode);
        Task<StaffMemberDTO?> RemoveQualificationFromStaffMemberAsync(string mecanographicNumber, string qualificationCode);
    }
}