using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using DataModel.Mapper.HumanResource;
using Domain.IRepository.HumanResource;
using Domain.Factory.HumanResource;
using Domain.Factory.Qualification;
using Domain.Model.HumanResource;
using Domain.Model.Shared;
using Microsoft.EntityFrameworkCore;

namespace DataModel.Repository.HumanResource
{
    public class StaffMemberRepository : IStaffMemberRepository
    {
        private readonly PiraeusPortContext _context;
        private readonly StaffMemberMapper _mapper;

        public StaffMemberRepository(
            PiraeusPortContext context,
            IStaffMemberFactory staffMemberFactory,
            IQualificationFactory qualificationFactory // mantido se o DI o fornece
        )
        {
            _context = context;
            _mapper = new StaffMemberMapper(staffMemberFactory);
        }

        // ------------------------ C R E A T E ------------------------
        public async Task AddAsync(StaffMember staff)
        {
            // Mapear escalares
            var dm = _mapper.ToDataModel(staff);

            // Sincronizar Many-to-Many apenas com qualificações que já existam na BD
            var domainCodes = (staff.Qualifications ?? new List<Domain.Model.Qualification.Qualification>())
                              .Select(q => q.Code.Value)
                              .ToHashSet();

            if (domainCodes.Count > 0)
            {
                var existingQs = await _context.Qualifications
                                               .Where(q => domainCodes.Contains(q.Code))
                                               .ToListAsync();

                dm.Qualifications = existingQs;
            }

            await _context.StaffMembers.AddAsync(dm);
            // SaveChanges é responsabilidade do UnitOfWork
        }

        // ------------------------ R E A D ------------------------
        public async Task<StaffMember?> GetByNumberAsync(Identifier mecanographicNumber, bool includeOperationalWindows = false)
        {
            var numberValue = mecanographicNumber.Value;

            var query = _context.StaffMembers
                                   .Include(s => s.Qualifications)
                                   .AsQueryable();

            if (includeOperationalWindows)
            {
                query = query.Include(s => s.OperationalWindows);
            }

            var dm = await query.AsNoTracking()
                                   .FirstOrDefaultAsync(s => s.MecanographicNumber == numberValue);

            return _mapper.ToDomain(dm);
        }

        public async Task<IEnumerable<StaffMember>> GetAllAsync(bool includeOperationalWindows = false)
        {
            var query = _context.StaffMembers
                                    .Include(s => s.Qualifications)
                                    .AsQueryable();

            if (includeOperationalWindows)
            {
                query = query.Include(s => s.OperationalWindows);
            }

            var dms = await query.AsNoTracking()
                                    .ToListAsync();

            return _mapper.ToDomainList(dms);
        }

        public async Task<IEnumerable<StaffMember>> GetFilteredAsync(string number, string name, string status, string qualificationCode, bool includeOperationalWindows = false)
        {
            var query = _context.StaffMembers
                                .Include(s => s.Qualifications)
                                .AsQueryable();

            if (includeOperationalWindows)
            {
                query = query.Include(s => s.OperationalWindows);
            }

            if (!string.IsNullOrWhiteSpace(number))
            {
                var n = number.Trim();
                query = query.Where(s => s.MecanographicNumber.Contains(n));
            }

            if (!string.IsNullOrWhiteSpace(name))
            {
                var nm = name.Trim();
                // usar Contains (ou EF.Functions.Like para perf caso queiras)
                query = query.Where(s => s.Name.Contains(nm));
            }

            if (!string.IsNullOrWhiteSpace(status))
            {
                var st = status.Trim();
                query = query.Where(s => s.CurrentStatus == st);
            }

            if (!string.IsNullOrWhiteSpace(qualificationCode))
            {
                var qc = qualificationCode.Trim();
                // staff that has any qualification whose code contains the provided string
                query = query.Where(s => s.Qualifications.Any(q => q.Code.Contains(qc)));
            }

            var dataModels = await query.AsNoTracking().ToListAsync();
            return _mapper.ToDomainList(dataModels);
        }

        // ------------------------ U P D A T E ------------------------
        public async Task Update(StaffMember staff)
        {
            // Carregar rastreado com M-M
            var existingDm = await _context.StaffMembers
                                           .Include(s => s.Qualifications)
                                           .FirstOrDefaultAsync(s => s.MecanographicNumber == staff.MecanographicNumber);

            if (existingDm == null)
                throw new DbUpdateConcurrencyException($"StaffMember with number {staff.MecanographicNumber} not found for update.");

            // 1) Atualizar escalares
            _mapper.UpdateDataModel(existingDm, staff);

            // 2) Sincronizar Many-to-Many (apenas qualificações existentes na BD)
            var domainCodes = (staff.Qualifications ?? new List<Domain.Model.Qualification.Qualification>())
                              .Select(q => q.Code.Value)
                              .ToHashSet();

            // Remover as que saíram
            var toRemove = existingDm.Qualifications
                                     .Where(qdm => !domainCodes.Contains(qdm.Code))
                                     .ToList();

            foreach (var q in toRemove)
                existingDm.Qualifications.Remove(q);

            // Adicionar as que faltam
            if (domainCodes.Count > 0)
            {
                var currentCodes = existingDm.Qualifications.Select(q => q.Code).ToHashSet();
                var missingCodes = domainCodes.Except(currentCodes).ToList();

                if (missingCodes.Count > 0)
                {
                    var toAdd = await _context.Qualifications
                                              .Where(q => missingCodes.Contains(q.Code))
                                              .ToListAsync();

                    foreach (var q in toAdd)
                        existingDm.Qualifications.Add(q);
                }
            }

            // SaveChanges é responsabilidade do UnitOfWork
        }

        // ------------------------ D E L E T E ------------------------
        public async Task Delete(StaffMember staff)
        {
            var numberValue = staff.MecanographicNumber;

            var dmToRemove = await _context.StaffMembers
                                           .FirstOrDefaultAsync(s => s.MecanographicNumber == numberValue);

            if (dmToRemove != null)
                _context.StaffMembers.Remove(dmToRemove);
            // SaveChanges é responsabilidade do UnitOfWork
        }

        // ------------------------ E X I S T S ------------------------
        public async Task<bool> ExistsByNumberAsync(Identifier mecanographicNumber)
        {
            var numberValue = mecanographicNumber.Value;
            return await _context.StaffMembers.AnyAsync(s => s.MecanographicNumber == numberValue);
        }
    }
}