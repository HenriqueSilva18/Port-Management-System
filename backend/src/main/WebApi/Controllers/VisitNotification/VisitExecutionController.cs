using Microsoft.AspNetCore.Mvc;
using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using Application.Services.VisitNotification;
using Application.DTO.VisitNotification;

namespace WebApi.Controllers.VisitNotification
{
    // Controller for managing the Vessel Visit Execution aggregate.
    [Route("api/[controller]")]
    [ApiController]
    public class VisitExecutionController : ControllerBase
    {
        private readonly IVisitExecutionService _visitExecutionService;
        private List<string> _errorMessages;

        public VisitExecutionController(IVisitExecutionService visitExecutionService)
        {
            _visitExecutionService = visitExecutionService;
            _errorMessages = new List<string>();
        }

        // --- GET Methods (Retrieval) ---
        
        // GET: api/VisitExecution
        // Gets all visit executions.
        [HttpGet]
        public async Task<ActionResult<IEnumerable<VisitExecutionDTO>>> GetVisitExecutions()
        {
            _errorMessages = new List<string>();
            var executions = await _visitExecutionService.GetAllAsync();
            return Ok(executions);
        }
        
        // GET: api/VisitExecution/{id}
        // Gets a specific visit execution by its ID.
        [HttpGet("{id}")]
        public async Task<ActionResult<VisitExecutionDTO>> GetVisitExecutionById(string id)
        {
            _errorMessages = new List<string>();
            VisitExecutionDTO? executionDTO = await _visitExecutionService.GetByIdAsync(id);

            if (executionDTO == null)
            {
                return NotFound($"Visit Execution with ID {id} not found.");
            }

            return Ok(executionDTO);
        }
        
        // GET: api/VisitExecution/notification/{notificationId}
        // Gets all visit executions for a specific notification.
        [HttpGet("notification/{notificationId}")]
        public async Task<ActionResult<IEnumerable<VisitExecutionDTO>>> GetVisitExecutionsByNotificationId(string notificationId)
        {
            _errorMessages = new List<string>();
            var executions = await _visitExecutionService.GetByNotificationIdAsync(notificationId);
            return Ok(executions);
        }

        // --- POST Method (Creation) ---
        
        // POST: api/VisitExecution
        // Creates a new Vessel Visit Execution based on an existing VVN.
        [HttpPost]
        [ProducesResponseType(StatusCodes.Status201Created, Type = typeof(VisitExecutionDTO))]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        public async Task<ActionResult<VisitExecutionDTO>> PostVisitExecution([FromBody] VisitExecutionInputDTO inputDTO)
        {
            _errorMessages = new List<string>();
            VisitExecutionDTO? resultDTO = await _visitExecutionService.CreateVisitExecutionAsync(inputDTO, _errorMessages);

            if (resultDTO != null)
            {
                // Returns 201 Created with location and complete output DTO
                return CreatedAtAction(nameof(GetVisitExecutionById), new { id = resultDTO.Id }, resultDTO);
            }
            
            // Returns 400 Bad Request with error messages
            return BadRequest(_errorMessages);
        }
    }
}
