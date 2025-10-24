using System.Collections.Generic;
using System.Threading.Tasks;
using System;
using Domain.Model.VisitNotification;
using Domain.Model.Shared;
using Domain.Model.Vessel;

namespace Domain.IRepository.VisitNotification
{
    // // Interface for the Notification repository, extending the generic repository.
    // // Defines methods specific to managing Notification aggregates.
    public interface INotificationRepository : IGenericRepository<Notification>
    {
        // // Gets a list of all Notifications.
        Task<IEnumerable<Notification>> GetAllAsync();

        // // Finds a Notification by its unique Identifier (PK).
        Task<Notification> GetByIdAsync(Identifier id);

        // // Finds Notifications submitted by a specific Representative (FK).
        Task<IEnumerable<Notification>> GetByRepresentativeIdAsync(Identifier representativeId);

        // // Finds Notifications related to a specific Organization (FK).
        Task<IEnumerable<Notification>> GetByOrganizationIdAsync(Identifier organizationId);

        // // Finds Notifications related to a specific Vessel (FK).
        Task<IEnumerable<Notification>> GetByVesselIMOAsync(IMO vesselIMO);

        // // Finds Notifications based on multiple criteria (status, representative, vessel, time range).
        Task<IEnumerable<Notification>> FindByCriteriaAsync(
            Identifier? representativeId = null,
            Identifier? organizationId = null,
            IMO? vesselIMO = null,
            NotificationStatus? status = null,
            DateTime? startDate = null,
            DateTime? endDate = null);

        // // Adds a new Notification aggregate to the repository.
        Task<Notification> Add(Notification notification);

        // // Updates an existing Notification aggregate.
        // // (Following the template from IColaboratorRepository)
        Task<Notification> Update(Notification notification, List<string> errorMessages);

        // // Checks if a Notification with the given Id exists.
        Task<bool> NotificationExistsAsync(Identifier id);

        // // Finds the last (highest) Notification ID for incremental generation.
        Task<Identifier> GetLastNotificationIdAsync();
    }
}