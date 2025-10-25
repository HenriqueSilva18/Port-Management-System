namespace Application.Services.HumanResource
{
    using Application.DTO.Qualification;
    using Application.DTO.HumanResource;
    using System.Collections.Generic;
    using System.Threading.Tasks;

    public interface IStaffMemberService
    {
        // CRUD: Create (método simplificado para StaffMemberService)
        Task<StaffMemberDTO> CreateStaffMemberAsync(StaffMemberDTO staffMemberDTO);

        // CRUD: Read - Obter por número mecanográfico
        Task<StaffMemberDTO> GetByNumberAsync(string mecanographicNumber);

        // CRUD: Read - Obter todos ou filtrar
        Task<IEnumerable<StaffMemberDTO>> GetStaffMembersAsync(string number, string name, string status);
        
        // CRUD: Update
        Task<StaffMemberDTO> UpdateStaffMemberAsync(string mecanographicNumber, StaffMemberDTO staffMemberDTO);

        // CRUD: Delete
        Task<bool> DeleteStaffMemberAsync(string mecanographicNumber);

        // Ações específicas de relacionamento
        Task<StaffMemberDTO> AddQualificationToStaffMemberAsync(string mecanographicNumber, string qualificationCode);
        Task<StaffMemberDTO> RemoveQualificationFromStaffMemberAsync(string mecanographicNumber, string qualificationCode);
    }
}