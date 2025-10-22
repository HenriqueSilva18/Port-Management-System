namespace DataModel.Repository.ShippingAgent;

using Microsoft.EntityFrameworkCore;
using DataModel.Model.ShippingAgent; // RepresentativeDataModel
using DataModel.Mapper.ShippingAgent; // RepresentativeMapper
using Domain.Model.ShippingAgent;  // Representative
using Domain.Model.Shared;         // CitizenId
using Domain.IRepository.ShippingAgent; // IRepresentativeRepository
using Microsoft.EntityFrameworkCore.ChangeTracking;
using System.Collections.Generic;
using System.Threading.Tasks;
using System.Linq;
using System;

/**
 * Implementação do Repositório para a entidade Representative.
 */
public class RepresentativeRepository : GenericRepository<Representative>, IRepresentativeRepository
{
    private readonly RepresentativeMapper _representativeMapper;

    public RepresentativeRepository(PiraeusPortContext context, RepresentativeMapper mapper) : base(context!)
    {
        _representativeMapper = mapper;
    }

    /**
     * Obtém uma lista de todos os Representantes.
     * Pode ser útil incluir a Organização a que pertencem.
     */
    public async Task<IEnumerable<Representative>> GetRepresentativesAsync()
    {
        try
        {
            // Incluir a Organização pode ser útil em alguns cenários
            var repDMs = await _context.Set<RepresentativeDataModel>()
                                     // .Include(r => r.Organization) // Descomentar se necessário
                                     .ToListAsync();

            return _representativeMapper.ToDomain(repDMs);
        }
        catch { throw; }
    }

    /**
     * Obtém um Representante pelo seu CitizenId (a chave).
     * @param citizenId O Value Object CitizenId a procurar.
     */
    public async Task<Representative> GetRepresentativeByIdAsync(CitizenId citizenId)
    {
        try
        {
            // Filtra pelo valor string do CitizenId
            var repDM = await _context.Set<RepresentativeDataModel>()
                                    // .Include(r => r.Organization) // Descomentar se necessário
                                    .FirstOrDefaultAsync(r => r.CitizenId == citizenId.Value);

            return _representativeMapper.ToDomain(repDM); // Mapper trata se repDM for null
        }
        catch { throw; }
    }

    /**
     * Adiciona um novo Representante.
     * Nota: Frequentemente, Representantes são adicionados através da Organização.
     * Este método permite adicioná-los isoladamente, se necessário.
     */
    public async Task<Representative> Add(Representative representative)
    {
        try
        {
            // Verificar se já existe (embora o Service deva ter feito isso)
            if (await RepresentativeExists(representative.GetId()))
            {
                 throw new InvalidOperationException($"Representative with Citizen ID '{representative.GetId().Value}' already exists.");
            }

            RepresentativeDataModel repDM = _representativeMapper.ToDataModel(representative);

            // Importante: A FK OrganizationId NÃO é definida aqui.
            // Se este método for chamado, assume-se que o Representante
            // (ainda) não pertence a uma Organização ou que a relação será
            // gerida noutro local (ex: ao adicionar à coleção da Organization).

            EntityEntry<RepresentativeDataModel> entry = _context.Set<RepresentativeDataModel>().Add(repDM);
            await _context.SaveChangesAsync();

            return _representativeMapper.ToDomain(entry.Entity);
        }
        catch { throw; }
    }

    /**
     * Atualiza um Representante existente.
     */
    public async Task<Representative> Update(Representative representative, List<string> errorMessages)
    {
        try
        {
            var repDM = await _context.Set<RepresentativeDataModel>()
                                    .FirstOrDefaultAsync(r => r.CitizenId == representative.GetId().Value);

            if (repDM == null)
            {
                errorMessages.Add("Not found");
                return null;
            }

            // Usar o Mapper para atualizar os campos permitidos
            _representativeMapper.UpdateDataModel(repDM, representative);

            _context.Entry(repDM).State = EntityState.Modified;
            await _context.SaveChangesAsync();

            return representative; // Retorna a entidade de domínio original
        }
        catch (DbUpdateConcurrencyException)
        {
            if (!await RepresentativeExists(representative.GetId())) { errorMessages.Add("Not found"); }
            else { throw; }
            return null;
        }
        catch { throw; }
    }

    /**
     * Verifica se um Representante existe pelo seu CitizenId.
     * @param citizenId O Value Object CitizenId a verificar.
     */
    public async Task<bool> RepresentativeExists(CitizenId citizenId)
    {
        return await _context.Set<RepresentativeDataModel>().AnyAsync(r => r.CitizenId == citizenId.Value);
    }
}
