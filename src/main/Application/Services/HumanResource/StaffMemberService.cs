namespace Application.Services.HumanResource
{
    using Application.DTO.HumanResource;
    using Domain.IRepository.HumanResource;
    using Domain.IRepository.Qualification;
    using Domain.Factory.HumanResource;
    using Domain.Factory.Qualification;
    using DataModel.UnitOfWork;
    using Domain.Model.Shared;
    using Domain.Model.HumanResource; // Importar para usar CurrentStatus
    using Domain.Model.Qualification; // <--- CORREÇÃO: Adicionar esta linha
    using System;
    using System.Collections.Generic;
    using System.Linq;
    using System.Threading.Tasks;

    public class StaffMemberService : IStaffMemberService
    {
        private readonly IUnitOfWork _unitOfWork;
        private readonly IStaffMemberRepository _staffRepository;
        private readonly IQualificationRepository _qualificationRepository;
        private readonly IStaffMemberFactory _staffFactory;

        public StaffMemberService(
            IUnitOfWork unitOfWork,
            IStaffMemberRepository staffRepository,
            IQualificationRepository qualificationRepository,
            IStaffMemberFactory staffFactory)
        {
            _unitOfWork = unitOfWork;
            _staffRepository = staffRepository;
            _qualificationRepository = qualificationRepository;
            _staffFactory = staffFactory;
        }

        // ----------------- CRUD IMPLEMENTATION -----------------

        public async Task<StaffMemberDTO> CreateStaffMemberAsync(StaffMemberDTO staffMemberDTO)
        {
            if (await _staffRepository.ExistsByNumberAsync(staffMemberDTO.MecanographicNumber))
            {
                throw new ArgumentException($"Staff member with number '{staffMemberDTO.MecanographicNumber}' already exists.");
            }
            
            // CONVERSÃO DE TIPO (STRING -> ENUM)
            if (!Enum.TryParse(staffMemberDTO.CurrentStatus, true, out CurrentStatus staffStatus))
            {
                throw new ArgumentException($"Invalid status value '{staffMemberDTO.CurrentStatus}' provided.");
            }
            
            // 1. Obtém as qualificações existentes
            // O tipo agora é resolvido corretamente para List<Qualification>
            var qualificationDomains = new List<Qualification>(); 
            if (staffMemberDTO.Qualifications?.Any() == true)
            {
                var codes = staffMemberDTO.Qualifications.Select(q => new Identifier(q.Code)).ToList();
                qualificationDomains.AddRange(await _qualificationRepository.GetByCodesAsync(codes));
            }
            
            // 2. Cria o objeto de Domínio StaffMember
            // O argumento qualificationDomains (List<Qualification>) agora corresponde ao parâmetro esperado (IEnumerable<Qualification>)
            var staffMember = _staffFactory.Create(
                staffMemberDTO.MecanographicNumber,
                staffMemberDTO.Name,
                staffMemberDTO.Email,
                staffMemberDTO.Phone,
                staffStatus, 
                qualificationDomains
            );

            await _staffRepository.AddAsync(staffMember);
            await _unitOfWork.CompleteAsync();

            return StaffMemberDTO.ToDTO(staffMember);
        }

        public async Task<StaffMemberDTO> GetByNumberAsync(string mecanographicNumber)
        {
            if (string.IsNullOrWhiteSpace(mecanographicNumber)) return null;
            var staff = await _staffRepository.GetByNumberAsync(mecanographicNumber.Trim());
            return StaffMemberDTO.ToDTO(staff);
        }

        public async Task<IEnumerable<StaffMemberDTO>> GetStaffMembersAsync(string number, string name, string status)
        {
            var staff = await _staffRepository.GetFilteredAsync(number, name, status);
            return StaffMemberDTO.ToDTO(staff);
        }

        public async Task<StaffMemberDTO> UpdateStaffMemberAsync(string mecanographicNumber, StaffMemberDTO staffMemberDTO)
        {
            var staffMember = await _staffRepository.GetByNumberAsync(mecanographicNumber);
            if (staffMember == null)
            {
                return null;
            }
            
            if (!Enum.TryParse(staffMemberDTO.CurrentStatus, true, out CurrentStatus staffStatus))
            {
                throw new ArgumentException($"Invalid status value '{staffMemberDTO.CurrentStatus}' provided.");
            }

            var updatedStaffMember = _staffFactory.Update(
                staffMember, 
                staffMemberDTO.Name, 
                staffMemberDTO.Email, 
                staffMemberDTO.Phone, 
                staffStatus
            );

            _staffRepository.Update(updatedStaffMember);
            await _unitOfWork.CompleteAsync();

            return StaffMemberDTO.ToDTO(updatedStaffMember);
        }

        public async Task<bool> DeleteStaffMemberAsync(string mecanographicNumber)
        {
            var staffMember = await _staffRepository.GetByNumberAsync(mecanographicNumber);

            if (staffMember == null)
            {
                return false;
            }

            _staffRepository.Delete(staffMember);
            await _unitOfWork.CompleteAsync();
            return true;
        }

        // ----------------- RELATIONSHIP ACTIONS -----------------
        
        public async Task<StaffMemberDTO> AddQualificationToStaffMemberAsync(string mecanographicNumber, string qualificationCode)
        {
            var staffMember = await _staffRepository.GetByNumberAsync(mecanographicNumber);
            if (staffMember == null) return null;

            var qualification = await _qualificationRepository.GetByCodeAsync(new Identifier(qualificationCode));
            if (qualification == null) 
                throw new ArgumentException($"Qualification with code '{qualificationCode}' not found.");

            if (!staffMember.AddQualification(qualification))
                throw new ArgumentException($"Staff member '{mecanographicNumber}' already has qualification '{qualificationCode}'.");

            _staffRepository.Update(staffMember);
            await _unitOfWork.CompleteAsync();
            
            return StaffMemberDTO.ToDTO(staffMember);
        }
        
        public async Task<StaffMemberDTO> RemoveQualificationFromStaffMemberAsync(string mecanographicNumber, string qualificationCode)
        {
            var staffMember = await _staffRepository.GetByNumberAsync(mecanographicNumber);
            if (staffMember == null) return null;

            var qualification = await _qualificationRepository.GetByCodeAsync(new Identifier(qualificationCode));
            if (qualification == null) 
                throw new ArgumentException($"Qualification with code '{qualificationCode}' not found.");

            if (!staffMember.RemoveQualification(qualification))
                throw new ArgumentException($"Staff member '{mecanographicNumber}' does not have qualification '{qualificationCode}'.");

            _staffRepository.Update(staffMember);
            await _unitOfWork.CompleteAsync();
            
            return StaffMemberDTO.ToDTO(staffMember);
        }
    }
}