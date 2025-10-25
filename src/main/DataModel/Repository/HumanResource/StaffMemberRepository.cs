using DataModel.Model.HumanResource;
using DataModel.Mapper.HumanResource;
using DataModel.Mapper.Qualification; // Para o construtor do StaffMemberMapper
using DataModel.Repository; // Para PiraeusPortContext
using Domain.IRepository.HumanResource;
using Domain.Factory.HumanResource;
using Domain.Factory.Qualification; // Para o construtor do QualificationMapper
using Domain.Model.HumanResource;
using Microsoft.EntityFrameworkCore;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

namespace DataModel.Repository.HumanResource
{
    public class StaffMemberRepository : IStaffMemberRepository
    {
        private readonly PiraeusPortContext _context;
        private readonly StaffMemberMapper _mapper;

        public StaffMemberRepository(
            PiraeusPortContext context,
            IStaffMemberFactory staffMemberFactory,
            IQualificationFactory qualificationFactory)
        {
            _context = context;
            // Criação do mapper (injetado via constructor injection, mas criado aqui se o UoW não o gerencia)
            // Nota: O ideal é injetar o StaffMemberMapper, mas mantive a lógica de criação.
            var qMapper = new QualificationMapper(); 
            _mapper = new StaffMemberMapper(staffMemberFactory, qMapper);
        }

        // ------------------------ C R U D ------------------------

        public async Task AddAsync(StaffMember staff)
        {
            var dm = _mapper.ToDataModel(staff);
            await _context.StaffMembers.AddAsync(dm);
        }

        public async Task<StaffMember> GetByNumberAsync(string mecanographicNumber)
        {
            if (string.IsNullOrWhiteSpace(mecanographicNumber)) return null;

            var dm = await _context.StaffMembers
                                   .Include(s => s.Qualifications) 
                                   .AsNoTracking()
                                   .FirstOrDefaultAsync(s => s.MecanographicNumber == mecanographicNumber.Trim());

            return _mapper.ToDomain(dm);
        }

        public void Update(StaffMember staff)
        {
            // O EF Core precisa de uma entidade rastreada ou de uma maneira de calcular as diferenças.

            // 1. Tenta obter a DataModel rastreada. Incluir Qualifications é CRUCIAL para rastrear a junção.
            var existingDm = _context.StaffMembers
                                     .Include(s => s.Qualifications) 
                                     .FirstOrDefault(s => s.MecanographicNumber == staff.MecanographicNumber);

            if (existingDm == null)
            {
                // Se a entidade não for encontrada, o repositório não pode atualizar.
                // A camada de Serviço deve garantir que a entidade existe antes de chamar Update.
                throw new DbUpdateConcurrencyException($"StaffMember with number {staff.MecanographicNumber} not found for update.");
            }

            // 2. O Mapper atualiza as propriedades simples e a lista de QUALIFICATIONS
            // na entidade rastreada (existingDm).
            _mapper.UpdateDataModel(existingDm, staff);
            
            // O EF Core (graças à chamada acima e ao rastreamento da coleção)
            // agora sabe quais qualificações adicionar/remover da tabela de junção
            // quando o UnitOfWork.CompleteAsync() for chamado.
        }

        public void Delete(StaffMember staff)
        {
            // Converte para DataModel (apenas a chave é usada)
            var dm = _mapper.ToDataModel(staff);
            
            _context.StaffMembers.Remove(dm);
        }

        // ------------------------ Q U E R Y ------------------------

        public async Task<bool> ExistsByNumberAsync(string mecanographicNumber)
        {
            return await _context.StaffMembers.AnyAsync(s => s.MecanographicNumber == mecanographicNumber.Trim());
        }

        public async Task<IEnumerable<StaffMember>> GetFilteredAsync(string number, string name, string status)
        {
            var query = _context.StaffMembers.Include(s => s.Qualifications).AsQueryable();

            if (!string.IsNullOrWhiteSpace(number))
            {
                query = query.Where(s => s.MecanographicNumber.Contains(number.Trim()));
            }

            if (!string.IsNullOrWhiteSpace(name))
            {
                query = query.Where(s => s.Name.Contains(name.Trim()));
            }

            if (!string.IsNullOrWhiteSpace(status))
            {
                query = query.Where(s => s.CurrentStatus == status.Trim());
            }

            var dataModels = await query.AsNoTracking().ToListAsync();
            return _mapper.ToDomainList(dataModels);
        }
    }
}