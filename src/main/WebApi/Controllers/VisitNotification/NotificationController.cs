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
             _errorMessages = new List<string>(); // Initialize error list for each request context
        }

        // --- GET Methods (Retrieval and Search) ---

        /// <summary>
        /// GET: api/Notification
        /// Gets all notifications.
        /// </summary>
        [HttpGet]
        public async Task<ActionResult<IEnumerable<NotificationDTO>>> GetAllNotifications()
        {
             _errorMessages = new List<string>(); // Reset errors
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
             _errorMessages = new List<string>(); // Reset errors
            NotificationDTO? notificationDTO = await _notificationService.GetByIdAsync(id);

            if (notificationDTO == null)
            {
                return NotFound($"Notification with ID {id} not found.");
            }

            return Ok(notificationDTO);
        }
        
        /// <summary>
        /// GET: api/Notification/search
        /// Finds notifications based on various criteria.
        /// Example: /api/Notification/search?representativeId=REP0000001&status=SUBMITTED
        /// </summary>
        [HttpGet("search")]
        public async Task<ActionResult<IEnumerable<NotificationDTO>>> FindNotifications(
            [FromQuery] string? representativeId = null,
            [FromQuery] string? organizationId = null,
            [FromQuery] string? vesselIMO = null,
            [FromQuery] NotificationStatus? status = null,
            [FromQuery] DateTime? startDate = null,
            [FromQuery] DateTime? endDate = null)
        {
             _errorMessages = new List<string>(); // Reset errors
            var notifications = await _notificationService.FindNotificationsByCriteriaAsync(
                representativeId, organizationId, vesselIMO, status, startDate, endDate);
            return Ok(notifications);
        }


        // --- POST Method (Creation) ---

        /// <summary>
        /// POST: api/Notification
        /// Creates a new Vessel Visit Notification.
        /// Accepts NotificationInputDTO which excludes server-generated fields.
        /// </summary>
        // --- MODIFICADO: Usa NotificationInputDTO ---
        [HttpPost]
        public async Task<ActionResult<NotificationDTO>> PostNotification([FromBody] NotificationInputDTO notificationInputDTO)
        {
             _errorMessages = new List<string>(); // Reset errors
            // Passa o InputDTO para o serviço
            NotificationDTO? resultDTO = await _notificationService.AddNotificationAsync(notificationInputDTO, _errorMessages);

            if (resultDTO != null)
            {
                // Retorna 201 Created com a localização e o DTO de saída completo
                return CreatedAtAction(nameof(GetNotificationById), new { id = resultDTO.Id }, resultDTO);
            }
            
            // Retorna 400 Bad Request com as mensagens de erro
            return BadRequest(_errorMessages);
        }

        // --- PATCH Methods (State Transitions) ---

        /// <summary>
        /// PATCH: api/Notification/{id}/submit
        /// Submits a notification for approval.
        /// </summary>
        [HttpPatch("{id}/submit")]
        public async Task<ActionResult<NotificationDTO>> SubmitNotification(string id)
        {
             _errorMessages = new List<string>(); // Reset errors
            NotificationDTO? resultDTO = await _notificationService.SubmitNotificationAsync(id, _errorMessages);

            if (resultDTO != null)
            {
                return Ok(resultDTO); // Return 200 OK with the updated DTO
            }

            return BadRequest(_errorMessages); // Or NotFound if appropriate
        }
        
        /// <summary>
        /// PATCH: api/Notification/{id}/approve
        /// Approves a notification (Port Authority action).
        /// Requires officerId and assignedDockId in the request body.
        /// </summary>
        [HttpPatch("{id}/approve")]
        public async Task<ActionResult<NotificationDTO>> ApproveNotification(string id, [FromBody] ApprovalRequest approvalRequest)
        {
             _errorMessages = new List<string>(); // Reset errors
             if (approvalRequest == null || string.IsNullOrWhiteSpace(approvalRequest.OfficerId) || string.IsNullOrWhiteSpace(approvalRequest.AssignedDockId))
             {
                 return BadRequest("Officer ID and Assigned Dock ID are required for approval.");
             }
             
            NotificationDTO? resultDTO = await _notificationService.ApproveNotificationAsync(id, approvalRequest.OfficerId, approvalRequest.AssignedDockId, _errorMessages);

            if (resultDTO != null)
            {
                return Ok(resultDTO);
            }

            return BadRequest(_errorMessages);
        }

        /// <summary>
        /// PATCH: api/Notification/{id}/reject
        /// Rejects a notification (Port Authority action).
        /// Requires officerId and reason in the request body.
        /// </summary>
        [HttpPatch("{id}/reject")]
        public async Task<ActionResult<NotificationDTO>> RejectNotification(string id, [FromBody] RejectionRequest rejectionRequest)
        {
             _errorMessages = new List<string>(); // Reset errors
             if (rejectionRequest == null || string.IsNullOrWhiteSpace(rejectionRequest.OfficerId) || string.IsNullOrWhiteSpace(rejectionRequest.Reason))
             {
                 return BadRequest("Officer ID and Reason are required for rejection.");
             }
             
            NotificationDTO? resultDTO = await _notificationService.RejectNotificationAsync(id, rejectionRequest.OfficerId, rejectionRequest.Reason, _errorMessages);

            if (resultDTO != null)
            {
                return Ok(resultDTO);
            }

            return BadRequest(_errorMessages);
        }

        /// <summary>
        /// PATCH: api/Notification/{id}/withdraw
        /// Withdraws a notification (Agent action).
        /// </summary>
        [HttpPatch("{id}/withdraw")]
        public async Task<ActionResult<NotificationDTO>> WithdrawNotification(string id)
        {
             _errorMessages = new List<string>(); // Reset errors
            NotificationDTO? resultDTO = await _notificationService.WithdrawNotificationAsync(id, _errorMessages);

            if (resultDTO != null)
            {
                return Ok(resultDTO);
            }

            return BadRequest(_errorMessages);
        }

        // --- PUT Method (Update - Use with caution) ---
        // Note: Full updates via PUT can be complex with DDD aggregates.
        // Consider more specific update methods or PATCH if possible.
        // The service layer should handle validation (e.g., only allow updates in IN_PROGRESS).
        // This current implementation uses NotificationDTO for updates, which might expose too much.
        
        /// <summary>
        /// PUT: api/Notification/{id}
        /// Updates notification details (potentially restricted by status).
        /// </summary>
        [HttpPut("{id}")]
        public async Task<ActionResult<NotificationDTO>> PutNotification(string id, [FromBody] NotificationDTO notificationDTO) // Consider a specific UpdateDTO
        {
             _errorMessages = new List<string>(); // Reset errors
            // Basic validation: ID in route must match ID in body
            if (id != notificationDTO.Id)
            {
                _errorMessages.Add("ID mismatch between route parameter and request body.");
                return BadRequest(_errorMessages);
            }
            
            // Call the service method (assuming it exists and takes NotificationDTO for update)
            // It's often better to have a specific Update method/DTO in the service
            // NotificationDTO? resultDTO = await _notificationService.UpdateNotificationDetailsAsync(id, notificationDTO, _errorMessages);
            
            // Placeholder if UpdateNotificationDetailsAsync doesn't exist yet
             await Task.Delay(10); // Simulate async call
             NotificationDTO? resultDTO = null; 
             _errorMessages.Add("Update via PUT is not fully implemented yet."); 


            if (resultDTO != null)
            {
                return Ok(resultDTO); // Return 200 OK with the updated DTO
            }
            
            // Return appropriate error (BadRequest, NotFound, etc.)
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
    }
}