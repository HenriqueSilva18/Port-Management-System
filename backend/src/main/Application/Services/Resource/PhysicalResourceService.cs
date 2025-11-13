using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Application.DTO.Resource;
using Application.Utils;
using DataModel.UnitOfWork;
using Domain.Factory.Resource;
using Domain.IRepository.Qualification;
using Domain.IRepository.Resource;
using Domain.Model.Resource;
using Domain.Model.Shared;

namespace Application.Services.Resource
{
    public class PhysicalResourceService : IPhysicalResourceService
    {
        private readonly IPhysicalResourceRepository _repo;
        private readonly IPhysicalResourceFactory _factory;
        private readonly IResourceStatusHistoryRepository _historyRepo;
        private readonly IQualificationRepository _qualificationRepo;
        private readonly IUnitOfWork _unitOfWork;

        public PhysicalResourceService(
            IPhysicalResourceRepository repo,
            IPhysicalResourceFactory factory,
            IResourceStatusHistoryRepository historyRepo,
            IQualificationRepository qualificationRepo,
            IUnitOfWork unitOfWork)
        {
            _repo = repo;
            _factory = factory;
            _historyRepo = historyRepo;
            _qualificationRepo = qualificationRepo;
            _unitOfWork = unitOfWork;
        }

        public async Task<PhysicalResourceDTO> CreateAsync(NewPhysicalResourceDTO dto)
        {
            var operationalWindows = MapOperationalWindowsDTO(dto.OperationalWindows);

            
            if (dto.RequiredStaff?.Any() == true)
            {
                await ValidateQualificationsExist(dto.RequiredStaff.Keys);
            }

            var lastId = await _repo.GetLastResourceIdAsync();
            string newCodeValue = IdentifierUtils.GenerateNextId("RES", lastId?.Value, "RES0000001");
            var code = new Identifier(newCodeValue);

            int retries = 3;
            while (retries > 0)
            {
                if (!await _repo.ExistsByCodeAsync(code))
                    break;

                lastId = await _repo.GetLastResourceIdAsync();
                newCodeValue = IdentifierUtils.GenerateNextId("RES", lastId?.Value, "RES0000001");
                code = new Identifier(newCodeValue);
                retries--;
            }

            if (await _repo.ExistsByCodeAsync(code))
                throw new InvalidOperationException("Failed to generate unique resource code after multiple attempts.");

            var type = Enum.Parse<ResourceType>(dto.Type, ignoreCase: true);
            var status = string.IsNullOrWhiteSpace(dto.Status)
                ? ResourceStatus.ACTIVE
                : Enum.Parse<ResourceStatus>(dto.Status, ignoreCase: true);

            var requiredStaff = dto.RequiredStaff ?? new Dictionary<string, int>();

            int setupTimeSeconds = dto.SetupTimeMinutes * 60;
            
            var domain = _factory.Create(
                code,
                dto.Description,
                type,
                dto.ContainersPerHour,
                dto.ContainersPerTrip,
                dto.AvgSpeedPerHour,
                dto.AssignedArea,
                status,
                setupTimeSeconds,
                requiredStaff,
                operationalWindows);

            await _repo.AddAsync(domain);
            await _unitOfWork.CompleteAsync();

            var result = PhysicalResourceDTO.FromDomain(domain);
            result.SetupTimeMinutes = setupTimeSeconds / 60;
            
            return result;
        }

        public async Task<PhysicalResourceDTO?> GetByCodeAsync(string code)
        {
            var d = await _repo.GetByCodeAsync(new Identifier(code));
            return d is null ? null : PhysicalResourceDTO.FromDomain(d);
        }

        public async Task<IReadOnlyCollection<PhysicalResourceDTO>> SearchAsync(
            string? code, string? description, string? type, string? status)
        {
            ResourceType? typeEnum = null;
            if (!string.IsNullOrWhiteSpace(type))
                typeEnum = Enum.Parse<ResourceType>(type, ignoreCase: true);

            ResourceStatus? statusEnum = null;
            if (!string.IsNullOrWhiteSpace(status))
                statusEnum = Enum.Parse<ResourceStatus>(status, ignoreCase: true);

            var results = await _repo.SearchAsync(code, description, typeEnum, statusEnum);
            return results.Select(PhysicalResourceDTO.FromDomain).ToList();
        }

        public async Task<PhysicalResourceDTO> UpdateAsync(string code, UpdatePhysicalResourceDTO dto)
        {
            var operationalWindows = dto.OperationalWindows != null
                ? MapOperationalWindowsDTO(dto.OperationalWindows)
                : null;
            
            var id = new Identifier(code);
            var existing = await _repo.GetByCodeAsync(id);
            if (existing is null)
                throw new ArgumentException($"Resource with code '{code}' not found.");

            if (dto.RequiredStaff?.Any() == true)
            {
                await ValidateQualificationsExist(dto.RequiredStaff.Keys);
            }

            var newStatus = Enum.Parse<ResourceStatus>(dto.Status, ignoreCase: true);

            
            int setupTimeSeconds = dto.SetupTimeMinutes * 60;

            if (existing.Status != newStatus)
            {
                if ((newStatus == ResourceStatus.INACTIVE || newStatus == ResourceStatus.MAINTENANCE)
                    && string.IsNullOrWhiteSpace(dto.StatusChangeReason))
                {
                    throw new ArgumentException(
                        $"A reason is required when changing status to {newStatus}.");
                }

                await CreateStatusHistoryEntry(
                    existing.Code,
                    existing.Status,
                    newStatus,
                    dto.StatusChangeReason);
            }

            existing.Update(
                dto.Description,
                newStatus,
                setupTimeSeconds,
                dto.AssignedArea,
                dto.ContainersPerHour,
                dto.ContainersPerTrip,
                dto.AvgSpeedPerHour,
                dto.RequiredStaff,
                operationalWindows);

            _repo.Update(existing);
            await _unitOfWork.CompleteAsync();

            return PhysicalResourceDTO.FromDomain(existing);
        }

        public async Task<bool> ChangeStatusAsync(string code, string newStatus, string? reason)
        {
            var id = new Identifier(code);
            var existing = await _repo.GetByCodeAsync(id);
            if (existing is null) return false;

            var statusEnum = Enum.Parse<ResourceStatus>(newStatus, ignoreCase: true);

            if ((statusEnum == ResourceStatus.INACTIVE || statusEnum == ResourceStatus.MAINTENANCE) 
                && string.IsNullOrWhiteSpace(reason))
            {
                throw new ArgumentException(
                    $"A reason is required when changing status to {statusEnum}.");
            }

            if (existing.Status == statusEnum)
                return true;

            await CreateStatusHistoryEntry(
                existing.Code,
                existing.Status,
                statusEnum,
                reason);

            existing.ChangeStatus(statusEnum);

            _repo.Update(existing);
            await _unitOfWork.CompleteAsync();

            return true;
        }

        public async Task<IReadOnlyCollection<ResourceStatusHistoryDTO>> GetStatusHistoryAsync(string code)
        {
            var id = new Identifier(code);
            var history = await _historyRepo.GetByResourceCodeAsync(id);
            return history.Select(ResourceStatusHistoryDTO.FromDomain).ToList();
        }

        private async Task ValidateQualificationsExist(IEnumerable<string> qualificationCodes)
        {
            foreach (var qualCode in qualificationCodes)
            {
                var exists = await _qualificationRepo.ExistsByCodeAsync(new Identifier(qualCode));
                if (!exists)
                    throw new ArgumentException($"Qualification '{qualCode}' does not exist.");
            }
        }

        private async Task CreateStatusHistoryEntry(
            Identifier resourceCode,
            ResourceStatus previousStatus,
            ResourceStatus newStatus,
            string? reason)
        {
            var lastHistoryId = await _historyRepo.GetLastHistoryIdAsync();
            string newHistoryIdValue = IdentifierUtils.GenerateNextId("HIS", lastHistoryId?.Value, "HIS0000001");
            var historyId = new Identifier(newHistoryIdValue);

            var history = new ResourceStatusHistory(
                historyId,
                resourceCode,
                previousStatus,
                newStatus,
                reason);

            await _historyRepo.AddAsync(history);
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