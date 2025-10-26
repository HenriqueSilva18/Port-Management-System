using Application.DTO.Qualification;
using DataModel.UnitOfWork;
using Domain.Factory.Qualification;
using Domain.IRepository.Qualification;
using Domain.Model.Shared;
using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using Application.Utils;
using DataModel.Mapper.Qualification;
using System.Linq;

// Alias
using DomainQualification = Domain.Model.Qualification.Qualification;

namespace Application.Services.Qualification
{
    public class QualificationService : IQualificationService
    {
        private readonly IUnitOfWork _unitOfWork;
        private readonly IQualificationRepository _qualificationRepo;
        private readonly IQualificationFactory _qualificationFactory;

        public QualificationService(
            IUnitOfWork unitOfWork, 
            IQualificationRepository qualificationRepo, 
            IQualificationFactory qualificationFactory)
        {
            _unitOfWork = unitOfWork;
            _qualificationRepo = qualificationRepo;
            _qualificationFactory = qualificationFactory;
        }

        public async Task<QualificationDTO> CreateQualificationAsync(NameQualificationDTO dto)
        {
            var lastId = await _qualificationRepo.GetLastQualificationIdAsync();
            string newCodeValue = IdentifierUtils.GenerateNextId("QUA", lastId?.Value, "QUA0000001");
            var code = new Identifier(newCodeValue);

            if (await _qualificationRepo.ExistsByNameAsync(dto.Name))
                throw new ArgumentException($"A qualification with name '{dto.Name}' already exists.");

            var qualification = _qualificationFactory.Create(code, dto.Name);
            await _qualificationRepo.AddAsync(qualification);
            await _unitOfWork.CompleteAsync();

            return QualificationDTO.ToDTO(qualification);
        }

        public async Task<QualificationDTO> UpdateQualificationAsync(string code, NameQualificationDTO nameQualificationDTO)
        {
            try
            {
                var codeId = new Identifier(code);
                var qualification = await _qualificationRepo.GetByCodeAsync(codeId);

                if (qualification == null)
                    return null;

                if (qualification.Name != nameQualificationDTO.Name && 
                    await _qualificationRepo.ExistsByNameAsync(nameQualificationDTO.Name))
                {
                    throw new ArgumentException($"A qualification with name '{nameQualificationDTO.Name}' already exists.");
                }

                var updated = qualification.UpdateName(nameQualificationDTO.Name);
                if (!updated)
                {
                    throw new ArgumentException("Invalid name provided for update. Check length and word count.");
                }

                _qualificationRepo.Update(qualification);
                await _unitOfWork.CompleteAsync();

                return QualificationDTO.ToDTO(qualification);
            }
            catch (ArgumentException ex) when (ex.Message.Contains("Identificador com formato inválido"))
            {
                // Invalid code format
                return null;
            }
        }

        public async Task<QualificationDTO> GetQualificationByCodeAsync(string code)
        {
            try
            {
                var codeId = new Identifier(code);
                var qualification = await _qualificationRepo.GetByCodeAsync(codeId);
                return QualificationDTO.ToDTO(qualification);
            }
            catch (ArgumentException ex) when (ex.Message.Contains("Identificador com formato inválido"))
            {
                // Invalid code format
                return null;
            }
        }

        // Fulfills AC5: GetAll (if code/name are null) and Filterable
        public async Task<IEnumerable<QualificationDTO>> GetQualificationsAsync(string? code, string? name)
        {
            IEnumerable<DomainQualification> qualifications;

            if (string.IsNullOrWhiteSpace(code) && string.IsNullOrWhiteSpace(name))
            {
                // Nenhum filtro → traz todos
                qualifications = await _qualificationRepo.GetAllAsync();
            }
            else
            {
                // Filtrado
                qualifications = await _qualificationRepo.GetFilteredAsync(code, name);
            }

            return qualifications.Select(QualificationDTO.ToDTO);
        }

        // New Delete method
        public async Task<bool> DeleteQualificationAsync(string code)
        {
            try
            {
                var codeId = new Identifier(code);
                var qualification = await _qualificationRepo.GetByCodeAsync(codeId);

                if (qualification == null)
                    return false; // Not found

                _qualificationRepo.Delete(qualification);
                await _unitOfWork.CompleteAsync();
                return true;
            }
            catch (ArgumentException ex) when (ex.Message.Contains("Identificador com formato inválido"))
            {
                // Invalid code format
                return false;
            }
        }
    }
}