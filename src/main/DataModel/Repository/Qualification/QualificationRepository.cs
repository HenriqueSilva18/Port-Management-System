using DataModel.Mapper.Qualification;
using DataModel.Repository;
using Domain.IRepository.Qualification;
using Domain.Model.Shared;
using Microsoft.EntityFrameworkCore;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

// Alias
using DomainQualification = Domain.Model.Qualification.Qualification;

namespace DataModel.Repository.Qualification
{
    public class QualificationRepository : IQualificationRepository
    {
        private readonly PiraeusPortContext _context;

        public QualificationRepository(PiraeusPortContext context)
        {
            _context = context;
        }

        public async Task AddAsync(DomainQualification qualification)
        {
            var dataModel = QualificationMapper.ToDataModel(qualification);
            await _context.Qualifications.AddAsync(dataModel);
        }

        public async Task<bool> ExistsByCodeAsync(Identifier code)
        {
            return await _context.Qualifications.AnyAsync(q => q.Code == code.Value);
        }

        public async Task<bool> ExistsByNameAsync(string name)
        {
            return await _context.Qualifications.AnyAsync(q => q.Name == name);
        }

        public async Task<DomainQualification> GetByCodeAsync(Identifier code)
        {
            var dataModel = await _context.Qualifications.FindAsync(code.Value);
            return QualificationMapper.ToDomain(dataModel);
        }

        public async Task<IEnumerable<DomainQualification>> GetFilteredAsync(string code, string name)
        {
            var query = _context.Qualifications.AsQueryable();

            if (!string.IsNullOrWhiteSpace(code))
            {
                query = query.Where(q => q.Code.Contains(code));
            }

            if (!string.IsNullOrWhiteSpace(name))
            {
                query = query.Where(q => q.Name.Contains(name));
            }

            var dataModels = await query.ToListAsync();
            return QualificationMapper.ToDomainList(dataModels);
        }

        public void Update(DomainQualification qualification)
        {
            var dataModel = QualificationMapper.ToDataModel(qualification);
            _context.Qualifications.Update(dataModel);
        }
        
        // New Delete implementation
        public void Delete(DomainQualification qualification)
        {
            var dataModel = QualificationMapper.ToDataModel(qualification);
            _context.Qualifications.Remove(dataModel);
        }
        
        public async Task<Identifier> GetLastQualificationIdAsync()
        {
            var lastIdString = await _context.Qualifications
                .OrderByDescending(q => q.Code) // Ordena pelo Code
                .Select(q => q.Code)
                .FirstOrDefaultAsync();
            
            if (lastIdString == null)
            {
                return null; // Tabela está vazia
            }
            
            return new Identifier(lastIdString);
        }
        
        /*public async Task<bool> IsQualificationInUseAsync(Identifier code)
        {
            bool usedByStaff = await _context.Set<StaffDataModel>()
                .AnyAsync(s => s.QualificationCodes.Contains(code.Value));

            bool usedByResources = await _context.Set<ResourceDataModel>()
                .AnyAsync(r => r.RequiredQualificationCodes.Contains(code.Value));

            return usedByStaff || usedByResources;
        }*/
        
    }
}