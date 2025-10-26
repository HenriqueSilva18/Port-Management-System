namespace Application.Services.HumanResource
{
    using Application.DTO.Qualification;
    using Application.DTO.HumanResource;
    using System.Collections.Generic;
    using System.Threading.Tasks;

    public interface IStaffMemberService
    {
        // CRUD: Create
        Task<StaffMemberDTO> CreateStaffMemberAsync(StaffMemberDTO staffMemberDTO);

        // CRUD: Read - Obter por número mecanográfico (pode não existir)
        Task<StaffMemberDTO?> GetByNumberAsync(string mecanographicNumber);

        // CRUD: Read - Obter todos (sem filtros)  ✅ NOVO
        Task<List<StaffMemberDTO>> GetAllAsync();

        // CRUD: Read - Obter com filtros
        Task<IEnumerable<StaffMemberDTO>> GetStaffMembersAsync(string number, string name, string status);
        
        // CRUD: Update (pode não existir)
        Task<StaffMemberDTO?> UpdateStaffMemberAsync(string mecanographicNumber, StaffMemberDTO staffMemberDTO);

        // CRUD: Delete (true=apagou, false=não encontrado)
        Task<bool> DeleteStaffMemberAsync(string mecanographicNumber);

        // Ações específicas de relacionamento (podem falhar por não existir → null)
        Task<StaffMemberDTO?> AddQualificationToStaffMemberAsync(string mecanographicNumber, string qualificationCode);
        Task<StaffMemberDTO?> RemoveQualificationFromStaffMemberAsync(string mecanographicNumber, string qualificationCode);
    }
}