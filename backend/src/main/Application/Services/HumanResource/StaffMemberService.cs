using Application.DTO.HumanResource;
using Application.DTO.Resource;
using Domain.IRepository.HumanResource;
using Domain.IRepository.Qualification;
using Domain.Factory.HumanResource;
using Domain.Factory.Qualification;
using Domain.Model.HumanResource;
using Domain.Model.Shared;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using DataModel.UnitOfWork;

namespace Application.Services.HumanResource
{
    public class StaffMemberService : IStaffMemberService
    {
        private readonly IStaffMemberRepository _staffMemberRepo;
        private readonly IQualificationRepository _qualificationRepo;
        private readonly IStaffMemberFactory _staffMemberFactory;
        private readonly IQualificationFactory _qualificationFactory;
        private readonly IUnitOfWork _unitOfWork;

        public StaffMemberService(
            IStaffMemberRepository staffMemberRepo,
            IQualificationRepository qualificationRepo,
            IStaffMemberFactory staffMemberFactory,
            IQualificationFactory qualificationFactory,
            IUnitOfWork unitOfWork)
        {
            _staffMemberRepo = staffMemberRepo;
            _qualificationRepo = qualificationRepo;
            _staffMemberFactory = staffMemberFactory;
            _qualificationFactory = qualificationFactory;
            _unitOfWork = unitOfWork;
        }

        private CurrentStatus ParseStatus(string statusString)
        {
            if (string.IsNullOrWhiteSpace(statusString))
                return CurrentStatus.Available; // default amigável

            if (!Enum.TryParse<CurrentStatus>(statusString, true, out var currentStatus))
                throw new ArgumentException($"Invalid staff member status value: {statusString}. Must be one of the defined statuses.", nameof(statusString));

            return currentStatus;
        }

        private StaffMemberDTO ToDTO(StaffMember staff) => StaffMemberDTO.ToDTO(staff);
        private IEnumerable<StaffMemberDTO> ToDTO(IEnumerable<StaffMember> staffMembers) => StaffMemberDTO.ToDTO(staffMembers);

        // ========== CREATE ==========
        public async Task<StaffMemberDTO> CreateStaffMemberAsync(StaffMemberDTO staffDTO)
        {
            var currentStatus = ParseStatus(staffDTO.CurrentStatus);

            var mecanographicNumberIdentifier = new Identifier(staffDTO.MecanographicNumber);

            if (await _staffMemberRepo.ExistsByNumberAsync(mecanographicNumberIdentifier))
            {
                
                throw new ArgumentException($"Staff member with number '{staffDTO.MecanographicNumber}' already exists.");
            }

           
            var qualifications = new List<Domain.Model.Qualification.Qualification>();
            if (staffDTO.Qualifications != null && staffDTO.Qualifications.Any())
            {
                foreach (var qDto in staffDTO.Qualifications)
                {
                    var qualIdentifier = new Identifier(qDto.Code);
                    var qualification = await _qualificationRepo.GetByCodeAsync(qualIdentifier);
                    if (qualification != null) qualifications.Add(qualification);
                }
            }

            var operationalWindows = MapOperationalWindowsDTO(staffDTO.OperationalWindows);

            var staffMember = _staffMemberFactory.Create(
                staffDTO.MecanographicNumber,
                staffDTO.Name,
                staffDTO.Email,
                staffDTO.Phone,                 
                currentStatus,
                qualifications,
                operationalWindows
            );

            await _staffMemberRepo.AddAsync(staffMember);
            await _unitOfWork.CompleteAsync();

            return ToDTO(staffMember);
        }

        // ========== READ: GetByNumber ==========
        public async Task<StaffMemberDTO?> GetByNumberAsync(string mecanographicNumber)
        {
            Identifier id;
            try { id = new Identifier(mecanographicNumber); } catch { return null; }

            var staff = await _staffMemberRepo.GetByNumberAsync(id, true);
            return staff == null ? null : ToDTO(staff);
        }

        // ========== READ: GetAll ==========
        public async Task<List<StaffMemberDTO>> GetAllAsync()
        {
           
            var staffMembers = await _staffMemberRepo.GetFilteredAsync(string.Empty, string.Empty, string.Empty, string.Empty, true);
            return ToDTO(staffMembers).ToList();
        }

        // ========== READ: Get ==========
        public async Task<IEnumerable<StaffMemberDTO>> GetStaffMembersAsync(string number, string name, string status, string qualification)
        {
            var staffMembers = await _staffMemberRepo.GetFilteredAsync(number, name, status, qualification, true);
            return ToDTO(staffMembers);
        }

        // ========== UPDATE ==========
        public async Task<StaffMemberDTO?> UpdateStaffMemberAsync(string number, StaffMemberDTO dto)
        {
            Identifier numberIdentifier;
            try { numberIdentifier = new Identifier(number); } catch { return null; }

            var staff = await _staffMemberRepo.GetByNumberAsync(numberIdentifier);
            if (staff == null) return null;

            // 1. Atualizar scalars
            var newStatus = ParseStatus(dto.CurrentStatus ?? staff.CurrentStatus.ToString());
            var name = dto.Name ?? staff.Name;
            var email = dto.Email ?? staff.Email;
            var phone = dto.Phone ?? staff.Phone;

            staff.UpdateDetails(name, email, phone, newStatus);

            // 2. Atualizar QUALIFICATIONS
            staff.ClearQualifications();

            if (dto.Qualifications != null)
            {
                foreach (var q in dto.Qualifications)
                {
                    var qId = new Identifier(q.Code);
                    var qualification = await _qualificationRepo.GetByCodeAsync(qId);

                    if (qualification != null)
                        staff.AddQualification(qualification);
                }
            }

            // 3. Atualizar OPERATIONAL WINDOWS
            staff.ClearOperationalWindows();

            if (dto.OperationalWindows != null)
            {
                foreach (var ow in dto.OperationalWindows)
                {
                    if (!Enum.TryParse<DayOfWeek>(ow.Day, true, out var day))
                        throw new ArgumentException("Invalid day");

                    if (!TimeSpan.TryParse(ow.StartTime, out var start))
                        throw new ArgumentException("Invalid start time");

                    if (!TimeSpan.TryParse(ow.EndTime, out var end))
                        throw new ArgumentException("Invalid end time");

                    staff.AddOperationalWindow(new OperationalWindow(day, start, end));
                }
            }

            await _staffMemberRepo.Update(staff);
            await _unitOfWork.CompleteAsync();

            return ToDTO(staff);
        }


        // ========== ADD QUALIFICATION ==========
        public async Task<StaffMemberDTO?> AddQualificationToStaffMemberAsync(string number, string qualificationCode)
        {
            Identifier numberIdentifier;
            try { numberIdentifier = new Identifier(number); } catch { return null; }

            var staff = await _staffMemberRepo.GetByNumberAsync(numberIdentifier);
            if (staff == null) return null;

            var qualificationCodeIdentifier = new Identifier(qualificationCode);
            var qualification = await _qualificationRepo.GetByCodeAsync(qualificationCodeIdentifier);
            if (qualification == null)
                throw new ArgumentException($"Qualification with code {qualificationCode} not found.");

            if (!staff.AddQualification(qualification))
                throw new ArgumentException($"Staff Member {number} already has qualification {qualificationCode}.");

            await _staffMemberRepo.Update(staff);
            await _unitOfWork.CompleteAsync();

            return ToDTO(staff);
        }

        // ========== REMOVE QUALIFICATION ==========
        public async Task<StaffMemberDTO?> RemoveQualificationFromStaffMemberAsync(string number, string qualificationCode)
        {
            Identifier numberIdentifier;
            try { numberIdentifier = new Identifier(number); } catch { return null; }

            var staff = await _staffMemberRepo.GetByNumberAsync(numberIdentifier);
            if (staff == null) return null;

            var qualificationCodeIdentifier = new Identifier(qualificationCode);
            var qualification = await _qualificationRepo.GetByCodeAsync(qualificationCodeIdentifier);
            if (qualification == null)
                throw new ArgumentException($"Qualification with code {qualificationCode} not found.");

            if (!staff.RemoveQualification(qualification))
                throw new ArgumentException($"Staff Member {number} does not possess qualification {qualificationCode}.");

            await _staffMemberRepo.Update(staff);
            await _unitOfWork.CompleteAsync();

            return ToDTO(staff);
        }

        // ========== DELETE ==========
        public async Task<bool> DeleteStaffMemberAsync(string mecanographicNumber)
        {
            Identifier id;
            try { id = new Identifier(mecanographicNumber); } catch { return false; }

            var staff = await _staffMemberRepo.GetByNumberAsync(id);
            if (staff == null) return false;

            await _staffMemberRepo.Delete(staff);
            await _unitOfWork.CompleteAsync();

            return true;
        }

        private static List<OperationalWindow> MapOperationalWindowsDTO(IEnumerable<OperationalWindowDTO>? dtos)
        {
            var list = new List<OperationalWindow>();
            if (dtos == null) return list;

            foreach (var dto in dtos)
            {
                if (dto == null) continue;

                if (!Enum.TryParse<DayOfWeek>(dto.Day, true, out var day))
                    throw new ArgumentException($"Invalid day: {dto.Day}");

                if (!TimeSpan.TryParse(dto.StartTime, out var start))
                    throw new ArgumentException($"Invalid start time: {dto.StartTime}");

                if (!TimeSpan.TryParse(dto.EndTime, out var end))
                    throw new ArgumentException($"Invalid end time: {dto.EndTime}");

                list.Add(new OperationalWindow(day, start, end));
            }

            return list;
        }
    }
}