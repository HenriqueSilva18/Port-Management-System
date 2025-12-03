using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using Application.DTO.VisitNotification;
using Application.Utils;
using Domain.IRepository.VisitNotification;
using Domain.Factory.VisitNotification;
using Domain.Model.VisitNotification;
using Domain.Model.Shared;
using DataModel.UnitOfWork;

namespace Application.Services.VisitNotification
{
    // Implementation of the IVisitExecutionService.
    public class VisitExecutionService : IVisitExecutionService
    {
        private readonly IUnitOfWork _unitOfWork;
        private readonly IVisitExecutionFactory _visitExecutionFactory;

        public VisitExecutionService(
            IUnitOfWork unitOfWork,
            IVisitExecutionFactory visitExecutionFactory)
        {
            _unitOfWork = unitOfWork ?? throw new ArgumentNullException(nameof(unitOfWork));
            _visitExecutionFactory = visitExecutionFactory ?? throw new ArgumentNullException(nameof(visitExecutionFactory));
        }

        // --- Retrieval Methods ---

        public async Task<IEnumerable<VisitExecutionDTO>> GetAllAsync()
        {
            var executions = await _unitOfWork.VisitExecutionRepository.GetAllAsync();
            return VisitExecutionDTO.ToDTO(executions);
        }

        public async Task<VisitExecutionDTO?> GetByIdAsync(string executionId)
        {
            try
            {
                var id = new Identifier(executionId);
                var execution = await _unitOfWork.VisitExecutionRepository.GetByIdAsync(id);
                return VisitExecutionDTO.ToDTO(execution);
            }
            catch (Exception)
            {
                return null;
            }
        }

        public async Task<IEnumerable<VisitExecutionDTO>> GetByNotificationIdAsync(string notificationId)
        {
            try
            {
                var id = new Identifier(notificationId);
                var executions = await _unitOfWork.VisitExecutionRepository.GetByNotificationIdAsync(id);
                return VisitExecutionDTO.ToDTO(executions);
            }
            catch (Exception)
            {
                return new List<VisitExecutionDTO>();
            }
        }

        // --- Creation Method ---

        public async Task<VisitExecutionDTO?> CreateVisitExecutionAsync(VisitExecutionInputDTO inputDTO, List<string> errorMessages)
        {
            try
            {
                // 1. Validate NotificationId
                Identifier notificationId;
                try
                {
                    notificationId = new Identifier(inputDTO.NotificationId);
                }
                catch (Exception ex)
                {
                    errorMessages.Add($"Invalid Notification ID format: {ex.Message}");
                    return null;
                }

                // 2. Verify that the Notification exists and is APPROVED
                var notification = await _unitOfWork.NotificationRepository.GetByIdAsync(notificationId);
                if (notification == null)
                {
                    errorMessages.Add($"Notification not found with ID: {inputDTO.NotificationId}");
                    return null;
                }

                if (notification.Status != NotificationStatus.APPROVED)
                {
                    errorMessages.Add($"Notification must be APPROVED to create a Visit Execution. Current status: {notification.Status}");
                    return null;
                }

                // 3. Validate CreatorId
                CitizenId creatorId;
                try
                {
                    creatorId = new CitizenId(inputDTO.CreatorId);
                }
                catch (Exception ex)
                {
                    errorMessages.Add($"Invalid Creator ID format: {ex.Message}");
                    return null;
                }

                // 4. Generate VVE ID
                var lastExecutionId = await _unitOfWork.VisitExecutionRepository.GetLastVisitExecutionIdAsync();
                string newExecutionIdValue = IdentifierUtils.GenerateNextId("VVE", lastExecutionId?.Value, "VVE0000001");

                // 5. Create VisitExecution Aggregate using Factory
                VisitExecution execution = _visitExecutionFactory.NewVisitExecution(
                    newExecutionIdValue,
                    inputDTO.NotificationId,
                    notification.VesselIMO.Value,
                    inputDTO.ActualArrivalTime,
                    inputDTO.CreatorId
                );

                // 6. Add VisitExecution to Repository
                await _unitOfWork.VisitExecutionRepository.Add(execution);

                // 7. Save Changes
                int changes = await _unitOfWork.CompleteAsync();
                if (changes == 0)
                {
                    errorMessages.Add("Warning: No changes were saved to the database.");
                }

                // 8. Convert saved VisitExecution to DTO and return
                return VisitExecutionDTO.ToDTO(execution);
            }
            catch (Exception ex)
            {
                errorMessages.Add($"Failed to create visit execution: {ex.Message}");
                return null;
            }
        }
    }
}
