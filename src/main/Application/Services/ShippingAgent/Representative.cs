// ==========================================
// Application.Services.ShippingAgent/RepresentativeService.cs
// ==========================================
using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using Application.DTO.ShippingAgent;
using Domain.Factory;
using Domain.IRepository;
using DataModel.UnitOfWork;

namespace Application.Services.ShippingAgent
{
	public class RepresentativeService : IRepresentativeService
	{
		private readonly IRepresentativeRepository _repRepo;
		private readonly IOrganizationRepository _orgRepo;
		private readonly IRepresentativeFactory _repFactory;
		private readonly IUnitOfWork _uow;

		public RepresentativeService(
			IRepresentativeRepository repRepo,
			IOrganizationRepository orgRepo,
			IRepresentativeFactory repFactory,
			IUnitOfWork uow)
		{
			_repRepo = repRepo;
			_orgRepo = orgRepo;
			_repFactory = repFactory;
			_uow = uow;
		}

		public async Task<RepresentativeDTO> CreateRepresentativeAsync(RepresentativeDTO dto)
		{
			// Cada representante pertence exatamente a uma Organization
			var org = await _orgRepo.GetByTaxNumberAsync(dto.OrganizationTaxNumber);
			if (org == null)
				throw new ArgumentException("Organization not found for given TaxNumber.");

			var rep = _repFactory.NewRepresentative(
				dto.Name,
				dto.CitizenID,
				dto.Nationality,
				dto.Email,
				dto.Phone,
				dto.OrganizationTaxNumber,
				isActive: true
			);

			_repRepo.Add(rep);
			await _uow.CompleteAsync();

			return RepresentativeDTO.ToDTO(rep);
		}

		public async Task<RepresentativeDTO> UpdateRepresentativeAsync(RepresentativeDTO dto)
		{
			// Usa o método síncrono do IGenericRepository<T>
			var current = _repRepo.GetById(dto.Id);
			if (current == null) return null;

			// Atualiza apenas dados próprios (a org não muda aqui)
			current.Update(dto.Name, dto.Nationality, dto.Email, dto.Phone);

			await _uow.CompleteAsync();
			return RepresentativeDTO.ToDTO(current);
		}

		public async Task<bool> DeactivateRepresentativeAsync(Guid id)
		{
			// Usa o método síncrono do IGenericRepository<T>
			var current = _repRepo.GetById(id);
			if (current == null) return false;

			current.Deactivate();
			await _uow.CompleteAsync();
			return true;
		}

		public async Task<IEnumerable<RepresentativeDTO>> GetByOrganizationAsync(string organizationTaxNumber)
		{
			var reps = await _repRepo.GetByOrganizationAsync(organizationTaxNumber);
			return RepresentativeDTO.ToDTO(reps);
		}
	}
}
