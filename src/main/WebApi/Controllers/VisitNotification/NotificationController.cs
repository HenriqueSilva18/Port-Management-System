using Microsoft.AspNetCore.Mvc;
using System;
using System.Collections.Generic;
using System.Threading.Tasks;

using Application.Services.VisitNotification; // // For INotificationService
using Application.DTO.VisitNotification;      // // For NotificationDTO
using Domain.Model.VisitNotification;        // // For NotificationStatus

namespace WebApi.Controllers.VisitNotification
{
    // // Controller for managing the Vessel Visit Notification aggregate.
    // // Follows the structure of ColaboratorController
    [Route("api/[controller]")]
    [ApiController]
    public class NotificationController : ControllerBase
    {
        private readonly INotificationService _notificationService;
        private readonly List<string> _errorMessages = new List<string>();

        public NotificationController(INotificationService notificationService)
        {
            _notificationService = notificationService;
        }

        // // --- GET Methods (Retrieval and Search) ---

        /// <summary>
        /// GET: api/Notification
        /// Gets all notifications (for port authority review).
        /// </summary>
        [HttpGet]
        public async Task<ActionResult<IEnumerable<NotificationDTO>>> GetAllNotifications()
        {
            IEnumerable<NotificationDTO> notifications = await _notificationService.GetAllAsync();
            return Ok(notifications);
        }

        /// <summary>
        /// GET: api/Notification/{id}
        /// Gets a specific notification by its ID.
        /// </summary>
        [HttpGet("{id}")]
        public async Task<ActionResult<NotificationDTO>> GetNotificationById(string id)
        {
            var notificationDTO = await _notificationService.GetByIdAsync(id);

            if (notificationDTO == null)
            {
                return NotFound();
            }

            return Ok(notificationDTO);
        }

        /// <summary>
        /// GET: api/Notification/search
        /// Finds notifications based on multiple criteria (status, representative, vessel, time).
        /// </summary>
        [HttpGet("search")]
        public async Task<ActionResult<IEnumerable<NotificationDTO>>> SearchNotifications(
            [FromQuery] string? representativeId,
            [FromQuery] string? organizationId,
            [FromQuery] string? vesselIMO,
            [FromQuery] NotificationStatus? status,
            [FromQuery] DateTime? startDate,
            [FromQuery] DateTime? endDate)
        {
            var results = await _notificationService.FindNotificationsByCriteriaAsync(
                representativeId,
                organizationId,
                vesselIMO,
                status,
                startDate,
                endDate);

            return Ok(results);
        }


        // // --- POST Method (Creation) ---

        /// <summary>
        /// POST: api/Notification
        /// Creates a new Notification aggregate (including 0-2 Manifests) with auto-generated IDs.
        /// </summary>
        [HttpPost]
        public async Task<ActionResult<NotificationDTO>> PostNotification([FromBody] NotificationDTO notificationDTO)
        {
            // // The service handles ID generation and saving all related Manifests.
            NotificationDTO? resultDTO = await _notificationService.AddNotificationAsync(notificationDTO, _errorMessages);

            if (resultDTO != null)
            {
                return CreatedAtAction(nameof(GetNotificationById), new { id = resultDTO.Id }, resultDTO);
            }
            
            // // Returns 400 Bad Request if validation or domain rules fail.
            return BadRequest(_errorMessages);
        }

        // // --- PUT/PATCH Methods (State Changes) ---

        /// <summary>
        /// PATCH: api/Notification/{id}/submit
        /// Changes the status of the notification from IN_PROGRESS or REJECTED to SUBMITTED.
        /// </summary>
        [HttpPatch("{id}/submit")]
        public async Task<ActionResult<NotificationDTO>> SubmitNotification(string id)
        {
            NotificationDTO? resultDTO = await _notificationService.SubmitNotificationAsync(id, _errorMessages);

            if (resultDTO != null)
            {
                return Ok(resultDTO);
            }

            return BadRequest(_errorMessages);
        }

        /// <summary>
        /// PATCH: api/Notification/{id}/approve
        /// Approves a submitted notification, assigning a dock. (Port Authority action)
        /// </summary>
        [HttpPatch("{id}/approve")]
        public async Task<ActionResult<NotificationDTO>> ApproveNotification(
            string id, 
            [FromQuery] string officerId, // // Temporary placeholder for the officer's ID
            [FromQuery] string assignedDockId) // // Dock ID must be assigned upon approval
        {
            NotificationDTO? resultDTO = await _notificationService.ApproveNotificationAsync(
                id, officerId, assignedDockId, _errorMessages);

            if (resultDTO != null)
            {
                return Ok(resultDTO);
            }

            return BadRequest(_errorMessages);
        }

        /// <summary>
        /// PATCH: api/Notification/{id}/reject
        /// Rejects a submitted notification, providing a reason. (Port Authority action)
        /// </summary>
        [HttpPatch("{id}/reject")]
        public async Task<ActionResult<NotificationDTO>> RejectNotification(
            string id, 
            [FromQuery] string officerId, // // Temporary placeholder for the officer's ID
            [FromQuery] string reason) // // Reason for rejection must be provided
        {
            NotificationDTO? resultDTO = await _notificationService.RejectNotificationAsync(
                id, officerId, reason, _errorMessages);

            if (resultDTO != null)
            {
                return Ok(resultDTO);
            }

            return BadRequest(_errorMessages);
        }
        
        /// <summary>
        /// PATCH: api/Notification/{id}/withdraw
        /// Withdraws a notification if status is IN_PROGRESS or SUBMITTED.
        /// </summary>
        [HttpPatch("{id}/withdraw")]
        public async Task<ActionResult<NotificationDTO>> WithdrawNotification(string id)
        {
            NotificationDTO? resultDTO = await _notificationService.WithdrawNotificationAsync(id, _errorMessages);

            if (resultDTO != null)
            {
                return Ok(resultDTO);
            }

            return BadRequest(_errorMessages);
        }

        /// <summary>
        /// PUT: api/Notification/{id}
        /// Updates notification details while IN_PROGRESS or REJECTED.
        /// </summary>
        [HttpPut("{id}")]
        public async Task<ActionResult<NotificationDTO>> PutNotification(string id, [FromBody] NotificationDTO notificationDTO)
        {
            if (id != notificationDTO.Id)
            {
                _errorMessages.Add("ID mismatch between route and request body.");
                return BadRequest(_errorMessages);
            }
            
            // // The service will handle checking the current status and domain rules.
            NotificationDTO? resultDTO = await _notificationService.UpdateNotificationDetailsAsync(id, notificationDTO, _errorMessages);

            if (resultDTO != null)
            {
                return Ok(resultDTO);
            }
            
            return BadRequest(_errorMessages);
        }
    }
}