using Microsoft.AspNetCore.Mvc;
using System;
using System.Collections.Generic;
using System.Threading.Tasks;

// Application Layer
using Application.Services.VisitNotification; // For INotificationService
using Application.DTO.VisitNotification;      // For NotificationDTO and NotificationInputDTO
// Domain Layer
using Domain.Model.VisitNotification;        // For NotificationStatus

namespace WebApi.Controllers.VisitNotification
{
    // Controller for managing the Vessel Visit Notification aggregate.
    using Microsoft.AspNetCore.Authorization;
    
    [Authorize] // Requires authentication for all endpoints
    [Route("api/[controller]")]
    [ApiController]
    public class NotificationController : ControllerBase
    {
        private readonly INotificationService _notificationService;
        // Use a local list for simplicity, but consider a more robust error handling mechanism
        private List<string> _errorMessages; 

        public NotificationController(INotificationService notificationService)
        {
            _notificationService = notificationService;
             _errorMessages = new List<string>();
        }

        // --- GET Methods (Retrieval and Search) ---
        
        // GET: api/Notification
        // Gets all notifications.
        [HttpGet]
        public async Task<ActionResult<IEnumerable<NotificationDTO>>> GetAllNotifications()
        {
             _errorMessages = new List<string>();
            IEnumerable<NotificationDTO> notifications = await _notificationService.GetAllAsync();
            return Ok(notifications);
        }
        
        // GET: api/Notification/{id}
        // Gets a specific notification by its ID.
        [HttpGet("{id}")]
        public async Task<ActionResult<NotificationDTO>> GetNotificationById(string id)
        {
             _errorMessages = new List<string>();
            NotificationDTO? notificationDTO = await _notificationService.GetByIdAsync(id);

            if (notificationDTO == null)
            {
                return NotFound($"Notification with ID {id} not found.");
            }

            return Ok(notificationDTO);
        }
        
        // GET: api/Notification/search
        // Finds notifications based on various criteria.
        [HttpGet("search")]
        public async Task<ActionResult<IEnumerable<NotificationDTO>>> FindNotifications(
            [FromQuery] string? representativeId = null,
            [FromQuery] string? organizationId = null,
            [FromQuery] string? vesselIMO = null,
            [FromQuery] NotificationStatus? status = null,
            [FromQuery] DateTime? startDate = null,
            [FromQuery] DateTime? endDate = null)
        {
             _errorMessages = new List<string>();
            var notifications = await _notificationService.FindNotificationsByCriteriaAsync(
                representativeId, organizationId, vesselIMO, status, startDate, endDate);
            return Ok(notifications);
        }


        // --- POST Method (Creation) ---
        
        // POST: api/Notification
        // Creates a new Vessel Visit Notification.
        [HttpPost]
        public async Task<ActionResult<NotificationDTO>> PostNotification([FromBody] NotificationInputDTO notificationInputDTO)
        {
             _errorMessages = new List<string>();
            NotificationDTO? resultDTO = await _notificationService.AddNotificationAsync(notificationInputDTO, _errorMessages);

            if (resultDTO != null)
            {
                // Returns 201 Created with location and complete output DTO
                return CreatedAtAction(nameof(GetNotificationById), new { id = resultDTO.Id }, resultDTO);
            }
            
            // Returns 400 Bad Request with error messages
            return BadRequest(_errorMessages);
        }

        // --- PATCH Methods (State Transitions) ---
        
        // PATCH: api/Notification/{id}/submit
        // Submits a notification for approval.
        [HttpPatch("{id}/submit")]
        public async Task<ActionResult<NotificationDTO>> SubmitNotification(string id)
        {
             _errorMessages = new List<string>();
            NotificationDTO? resultDTO = await _notificationService.SubmitNotificationAsync(id, _errorMessages);

            if (resultDTO != null)
            {
                return Ok(resultDTO); // Return 200 OK with the updated DTO
            }

            return BadRequest(_errorMessages); // Or NotFound if appropriate
        }
        
        // PATCH: api/Notification/{id}/approve
        // Approves a notification (Port Authority action).
        [HttpPatch("{id}/approve")]
        [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(NotificationDTO))]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        public async Task<ActionResult<NotificationDTO>> ApproveNotification(string id, [FromBody] ApprovalRequest request)
        {
            _errorMessages = new List<string>();
            var resultDto = await _notificationService.ApproveNotificationAsync(id, request.OfficerId, request.AssignedDockId, _errorMessages);

            if (resultDto != null)
            {
                return Ok(resultDto);
            }
            if (_errorMessages.Contains("Notification not found."))
            {
                return NotFound(_errorMessages);
            }
            return BadRequest(_errorMessages);
        }
        
        // PATCH: api/Notification/{id}/reject
        // Rejects a notification (Port Authority action).
        [HttpPatch("{id}/reject")]
        [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(NotificationDTO))]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        public async Task<ActionResult<NotificationDTO>> RejectNotification(string id, [FromBody] RejectionRequest request)
        {
            _errorMessages = new List<string>();
            var resultDto = await _notificationService.RejectNotificationAsync(id, request.OfficerId, request.Reason, _errorMessages);

            if (resultDto != null)
            {
                return Ok(resultDto);
            }
            if (_errorMessages.Contains("Notification not found."))
            {
                return NotFound(_errorMessages);
            }
            return BadRequest(_errorMessages);
        }
        
        // PATCH: api/Notification/{id}/withdraw
        // Withdraws a notification (Agent action).
        [HttpPatch("{id}/withdraw")]
        public async Task<ActionResult<NotificationDTO>> WithdrawNotification(string id)
        {
             _errorMessages = new List<string>();
            NotificationDTO? resultDTO = await _notificationService.WithdrawNotificationAsync(id, _errorMessages);

            if (resultDTO != null)
            {
                return Ok(resultDTO);
            }

            return BadRequest(_errorMessages);
        }
        
        // --- Helper classes for request bodies ---
        public class ApprovalRequest
        {
            public string OfficerId { get; set; }
            public string AssignedDockId { get; set; }
        }

        public class RejectionRequest
        {
            public string OfficerId { get; set; }
            public string Reason { get; set; }
        }
        
        [HttpPut("{id}")]
        [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(NotificationDTO))]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        public async Task<ActionResult<NotificationDTO>> UpdateNotification(string id, [FromBody] NotificationUpdateDTO updateDto)
        {
            _errorMessages = new List<string>();
            var resultDto = await _notificationService.UpdateNotificationAsync(id, updateDto, _errorMessages);

            if (resultDto != null)
            {
                return Ok(resultDto);
            }

            // Determine if the error was NotFound or BadRequest based on messages
            if (_errorMessages.Any(e => e.Contains("not found", StringComparison.OrdinalIgnoreCase)))
            {
                return NotFound(_errorMessages);
            }

            // Otherwise, assume BadRequest (invalid status, validation error, etc.)
            return BadRequest(_errorMessages);
        }
    }
}