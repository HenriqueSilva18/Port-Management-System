using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using Application.DTO.ComplementaryTask;
using Application.Services.ComplementaryTask;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace WebApi.Controllers.ComplementaryTask
{
    [Route("api/[controller]")]
    [ApiController]
    public class ComplementaryTasksController : ControllerBase
    {
        private readonly IComplementaryTaskService _service;

        public ComplementaryTasksController(IComplementaryTaskService service)
        {
            _service = service;
        }

        [HttpPost]
        [Authorize(Roles = "LogisticsOperator, Admin")]
        public async Task<ActionResult<ComplementaryTaskDTO>> Create([FromBody] CreateTaskDTO dto)
        {
            try
            {
                var task = await _service.CreateTaskAsync(dto);
                return CreatedAtAction(nameof(GetByVisit), new { visitId = task.VisitExecutionId }, task);
                // Note: GetByVisit returns a list, so this location header is approximation. 
                // A GetById endpoint would be better for Location header.
            }
            catch (ArgumentException ex)
            {
                return BadRequest(ex.Message);
            }
            catch (Exception ex)
            {
                return StatusCode(500, "Internal server error: " + ex.Message);
            }
        }

        [HttpGet("visit/{visitId}")]
        [Authorize(Roles = "LogisticsOperator, Admin")]
        public async Task<ActionResult<List<ComplementaryTaskDTO>>> GetByVisit(string visitId)
        {
            var tasks = await _service.GetTasksByVisitAsync(visitId);
            return Ok(tasks);
        }

        [HttpGet("categories")]
        [AllowAnonymous]
        public async Task<ActionResult<List<CategoryDTO>>> GetCategories()
        {
            Console.WriteLine("DEBUG: GetCategories called");
            var categories = await _service.GetAllCategoriesAsync();
            Console.WriteLine($"DEBUG: Found {categories.Count} categories");
            return Ok(categories);
        }

        [HttpPut("{id}")]
        [Authorize(Roles = "LogisticsOperator, Admin")]
        public async Task<ActionResult<ComplementaryTaskDTO>> Update(Guid id, [FromBody] UpdateTaskDTO dto)
        {
            try
            {
                var task = await _service.UpdateTaskAsync(id, dto);
                return Ok(task);
            }
            catch (ArgumentException ex)
            {
                return BadRequest(ex.Message);
            }
        }
    }
}
