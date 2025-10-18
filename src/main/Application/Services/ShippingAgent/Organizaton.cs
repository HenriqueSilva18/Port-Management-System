// ==========================================
// Application.Services.ShippingAgent/OrganizationService.cs
// (padrão igual ao StorageAreaService: Factory + Repo + UnitOfWork)
// ==========================================
using Application.DTO.ShippingAgent;
using Domain.Factory;
using Domain.IRepository;
using Domain.Model.ShippingAgent;
using DataModel.UnitOfWork;

namespace Application.Services.ShippingAgent
{
	public class OrganizationService : IOrganizationService
	{
		private readonly IOrganizationRepository _orgRepo;
		private readonly IRepresentativeRepository _repRepo;
		private readonly IOrganizationFactory _orgFactory;
		private readonly IRepresentativeFactory _repFactory;
		private readonly IUnitOfWork _uow;

		public OrganizationService(IOrganizationRepository orgRepo, IRepresentativeRepository repRepo, IOrganizationFactory orgFactory, IRepresentativeFactory repFactory, IUnitOfWork uow)
		{
			_orgRepo = orgRepo;
			_repRepo = repRepo;
			_orgFactory = orgFactory;
			_repFactory = repFactory;
			_uow = uow;
		}

		public async Task<OrganizationDTO> RegisterOrganizationAsync(OrganizationRegistrationDTO registration)
		{
			// Regras (US 2.2.5)
			if (registration == null) throw new ArgumentNullException(nameof(registration));
			if (registration.Representatives == null || registration.Representatives.Count < 1)
				throw new ArgumentException("At least one representative is required for organization registration.");

			var org = _orgFactory.NewOrganization(
				registration.Identifier,
				registration.TaxNumber,
				registration.LegalName,
				registration.AlternativeName,
				registration.Street,
				registration.PostalCode
			);

			// Persist Organization
			_orgRepo.Add(org);

			// Persist Representatives (todos obrigatoriamente ligados a esta org)
			foreach (var r in registration.Representatives)
			{
				var rep = _repFactory.NewRepresentative(
					r.Name,
					r.CitizenID,
					r.Nationality,
					r.Email,
					r.Phone,
					registration.TaxNumber,
					isActive: true
				);
				_repRepo.Add(rep);
			}

			await _uow.CompleteAsync(); // padrão do teu StorageAreaService.
			return OrganizationDTO.ToDTO(org);
		}

		public async Task<OrganizationDTO> GetOrganizationByTaxNumberAsync(string taxNumber)
		{
			var org = await _orgRepo.GetByTaxNumberAsync(taxNumber);
			return OrganizationDTO.ToDTO(org);
		}

		public async Task<IEnumerable<OrganizationDTO>> GetAllOrganizationsAsync()
		{
			var all = _orgRepo.GetAll();
			return OrganizationDTO.ToDTO(all);
		}
	}
}
