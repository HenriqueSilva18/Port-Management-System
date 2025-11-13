using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using DataModel.Mapper.Resource;
using DataModel.Model.Qualification;
using DataModel.Model.Resource;
using Domain.IRepository.Resource;
using Domain.Model.Resource;
using Domain.Model.Shared;
using Microsoft.EntityFrameworkCore;

namespace DataModel.Repository.Resource
{
    public class PhysicalResourceRepository : IPhysicalResourceRepository
    {
        private readonly PiraeusPortContext _context;
        
        public PhysicalResourceRepository(PiraeusPortContext context) => _context = context;

        public async Task<bool> ExistsByCodeAsync(Identifier code)
            => await _context.Set<PhysicalResourceDataModel>().AnyAsync(r => r.Code == code.Value);

        public async Task<PhysicalResource?> GetByCodeAsync(Identifier code)
        {
            var dm = await _context.Set<PhysicalResourceDataModel>()
                .Include(r => r.RequiredStaff)
                .Include(r => r.OperationalWindows)
                .FirstOrDefaultAsync(r => r.Code == code.Value);
            return dm is null ? null : PhysicalResourceMapper.ToDomain(dm);
        }

        public async Task AddAsync(PhysicalResource resource)
        {
            var dm = PhysicalResourceMapper.ToDataModel(resource);

            if (resource.RequiredStaff.Any())
            {
                dm.RequiredStaff = resource.RequiredStaff
                    .Select(kvp => new PhysicalResourceRequiredStaffDataModel
                    {
                        ResourceCode = resource.Code.Value,
                        QualificationCode = kvp.Key,
                        Count = kvp.Value
                    })
                    .ToList();
            }
            
            if (resource.OperationalWindows.Any())
            {
                dm.OperationalWindows = resource.OperationalWindows
                    .Select(ow => new PhysicalResourceOperationalWindowDataModel
                    {
                        ResourceCode = resource.Code.Value,
                        DayOfWeek = (int)ow.Day,
                        StartMinutes = (int)ow.Start.TotalMinutes,
                        EndMinutes = (int)ow.End.TotalMinutes
                    })
                    .ToList();
            }


            await _context.Set<PhysicalResourceDataModel>().AddAsync(dm);
        }

        public void Update(PhysicalResource resource)
        {
            var tracked = _context.Set<PhysicalResourceDataModel>()
                .Include(r => r.RequiredStaff)
                .Include(r => r.OperationalWindows)
                .First(r => r.Code == resource.Code.Value);
            
            tracked.Description = resource.Description;
            tracked.Type = (int)resource.Type;
            tracked.ContainersPerHour = resource.ContainersPerHour;
            tracked.ContainersPerTrip = resource.ContainersPerTrip;
            tracked.AvgSpeedPerHour = resource.AvgSpeedPerHour;
            tracked.AssignedArea = resource.AssignedArea;
            tracked.Status = (int)resource.Status;
            tracked.SetupTimeSeconds = resource.SetupTimeSeconds;

            // ----- REQUIRED STAFF -----
            tracked.RequiredStaff.Clear();
            foreach (var kvp in resource.RequiredStaff)
            {
                tracked.RequiredStaff.Add(new PhysicalResourceRequiredStaffDataModel
                {
                    ResourceCode = resource.Code.Value,
                    QualificationCode = kvp.Key,
                    Count = kvp.Value
                });
            }
            
            // ----- OPERATIONAL WINDOWS -----
            tracked.OperationalWindows.Clear();
            foreach (var ow in resource.OperationalWindows)
            {
                tracked.OperationalWindows.Add(new PhysicalResourceOperationalWindowDataModel
                {
                    ResourceCode = resource.Code.Value,
                    DayOfWeek = (int)ow.Day,
                    StartMinutes = (int)ow.Start.TotalMinutes,
                    EndMinutes = (int)ow.End.TotalMinutes
                });
            }

            
        }

        public async Task<IReadOnlyCollection<PhysicalResource>> SearchAsync(
            string? code, string? description, ResourceType? type, ResourceStatus? status)
        {
            var query = _context.Set<PhysicalResourceDataModel>()
                        .Include(r => r.RequiredStaff)
                        .Include(r => r.OperationalWindows)
                        .AsQueryable();

            if (!string.IsNullOrWhiteSpace(code))
                query = query.Where(r => r.Code.Contains(code));
            if (!string.IsNullOrWhiteSpace(description))
                query = query.Where(r => r.Description.Contains(description));
            if (type.HasValue)
                query = query.Where(r => r.Type == (int)type.Value);
            if (status.HasValue)
                query = query.Where(r => r.Status == (int)status.Value);

            var list = await query.ToListAsync();
            return list.Select(PhysicalResourceMapper.ToDomain).ToList();
        }
        
        public async Task<Identifier?> GetLastResourceIdAsync()
        {
            var lastCode = await _context.Set<PhysicalResourceDataModel>()
                .OrderByDescending(r => r.Code)
                .Select(r => r.Code)
                .FirstOrDefaultAsync();

            return lastCode == null ? null : new Identifier(lastCode);
        }
    }
}