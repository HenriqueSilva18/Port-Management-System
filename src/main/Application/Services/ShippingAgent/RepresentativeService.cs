namespace Application.Services.ShippingAgent
{
    using System;
    using System.Collections.Generic;
    using System.Linq;
    using System.Threading.Tasks;

    using Application.DTO.ShippingAgent;

    using Domain.IRepository.ShippingAgent;    // IOrganizationRepository
    using Domain.Model.Shared;                 // Identifier, CitizenId
    using Domain.Model.ShippingAgent;          // Organization, Representative

    /// <summary>
    /// App service para Representatives usando o Aggregate Root Organization.
    /// Não usa OrganizationId no DTO; a org vem da rota (organizationIdentifier).
    /// </summary>
    public class RepresentativeService : IRepresentativeService
    {
        private readonly IOrganizationRepository _organizationRepository;

        public RepresentativeService(IOrganizationRepository organizationRepository)
        {
            _organizationRepository = organizationRepository;
        }

        public async Task<IEnumerable<RepresentativeDTO>> GetByOrganizationAsync(string organizationIdentifier)
        {
            var org = await LoadOrganizationOrThrow(organizationIdentifier);
            return RepresentativeDTO.ToDTO(org.GetRepresentatives());
        }

        public async Task<RepresentativeDTO?> GetByIdAsync(string organizationIdentifier, string citizenId)
        {
            var org = await LoadOrganizationOrThrow(organizationIdentifier);
            var rep = org.GetRepresentatives().FirstOrDefault(r => r.GetId().Value == citizenId);
            return rep == null ? null : RepresentativeDTO.ToDTO(rep);
        }

        public async Task<RepresentativeDTO?> CreateAsync(string organizationIdentifier, RepresentativeDTO dto, List<string> errors)
        {
            var org = await LoadOrganizationOrThrow(organizationIdentifier);

            Representative repDomain;
            try
            {
                repDomain = RepresentativeDTO.ToDomain(dto);
            }
            catch (ArgumentException ex)
            {
                errors.Add("Erro de validação do Representative: " + ex.Message);
                return null;
            }

            if (!org.AddRepresentative(repDomain))
            {
                errors.Add($"Não foi possível adicionar o Representative. Verifica duplicados (CitizenId={dto.CitizenId}) ou regras do agregado.");
                return null;
            }

            await _organizationRepository.Update(org, errors);
            if (errors.Count > 0) return null;

            return RepresentativeDTO.ToDTO(repDomain);
        }

        public async Task<bool> UpdateContactAsync(string organizationIdentifier, string citizenId, RepresentativeDTO dto, List<string> errors)
        {
            if (!string.Equals(citizenId, dto.CitizenId, StringComparison.Ordinal))
            {
                errors.Add("Conflito de IDs: o citizenId da rota não coincide com o do corpo.");
                return false;
            }

            var org = await LoadOrganizationOrThrow(organizationIdentifier);

            var rep = org.GetRepresentatives().FirstOrDefault(r => r.GetId().Value == citizenId);
            if (rep == null)
            {
                errors.Add($"Representative com CitizenId '{citizenId}' não encontrado na organização '{organizationIdentifier}'.");
                return false;
            }

            try
            {
                RepresentativeDTO.UpdateToDomain(rep, dto); // atualiza email/phone via domínio
            }
            catch (ArgumentException ex)
            {
                errors.Add("Erro ao atualizar contactos: " + ex.Message);
                return false;
            }

            await _organizationRepository.Update(org, errors);
            return errors.Count == 0;
        }

        public async Task<bool> DeactivateAsync(string organizationIdentifier, string citizenId, List<string> errors)
        {
            var org = await LoadOrganizationOrThrow(organizationIdentifier);

            var removed = org.RemoveRepresentative(new CitizenId(citizenId)); // respeita “não remover o último”
            if (!removed)
            {
                errors.Add("Não foi possível desativar/remover o Representative (pode ser o último da organização ou não existir).");
                return false;
            }

            await _organizationRepository.Update(org, errors);
            return errors.Count == 0;
        }

        // -------- Helpers --------
        private async Task<Organization> LoadOrganizationOrThrow(string organizationIdentifier)
        {
            Identifier id;
            try
            {
                id = new Identifier(organizationIdentifier);
            }
            catch (ArgumentException ex)
            {
                throw new ArgumentException("Formato de Organization Identifier inválido: " + ex.Message);
            }

            var org = await _organizationRepository.GetOrganizationByIdAsync(id);
            if (org == null)
            {
                throw new KeyNotFoundException($"Organization '{organizationIdentifier}' não encontrada.");
            }
            return org;
        }
    }
}
