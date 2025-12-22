using Microsoft.AspNetCore.Mvc;
using Application.Services.ComplementaryTaskCategory;
using Application.DTO.ComplementaryTaskCategory;
using Microsoft.AspNetCore.Authorization;
using System;
using System.Threading.Tasks;

namespace WebApi.Controllers.ComplementaryTaskCategory
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize(Policy = "RequireRole_ADMIN_PORT_OPERATIONS_SUPERVISOR")]
    public class ComplementaryTaskCategoryController : ControllerBase
    {
        private readonly IComplementaryTaskCategoryService _categoryService;

        public ComplementaryTaskCategoryController(IComplementaryTaskCategoryService categoryService)
        {
            _categoryService = categoryService;
        }

        // POST /api/ComplementaryTaskCategory
        [HttpPost]
        public async Task<IActionResult> CreateCategory([FromBody] CreateComplementaryTaskCategoryDTO dto)
        {
            if (dto == null)
                return BadRequest("The category payload is required.");

            try
            {
                var createdCategory = await _categoryService.CreateCategoryAsync(dto);
                return Created($"api/ComplementaryTaskCategory/{createdCategory.Code}", createdCategory);
            }
            catch (ArgumentException ex)
            {
                return BadRequest(ex.Message);
            }
        }

        // GET /api/ComplementaryTaskCategory
        [HttpGet]
        public async Task<IActionResult> GetCategories([FromQuery] string? code = null, [FromQuery] string? name = null)
        {
            var categories = await _categoryService.GetCategoriesAsync(code, name);
            return Ok(categories);
        }

        // GET /api/ComplementaryTaskCategory/{code}
        [HttpGet("{code}")]
        public async Task<IActionResult> GetCategoryByCode(string code)
        {
            var category = await _categoryService.GetCategoryByCodeAsync(code);
            if (category == null)
                return NotFound($"Category with code '{code}' not found.");

            return Ok(category);
        }

        // PUT /api/ComplementaryTaskCategory/{code}
        [HttpPut("{code}")]
        public async Task<IActionResult> UpdateCategory(string code, [FromBody] UpdateComplementaryTaskCategoryDTO dto)
        {
            if (dto == null)
                return BadRequest("The category payload is required.");

            try
            {
                var result = await _categoryService.UpdateCategoryAsync(code, dto);
                if (result == null)
                    return NotFound($"Category with code '{code}' not found.");

                return Ok(result);
            }
            catch (ArgumentException ex)
            {
                return BadRequest(ex.Message);
            }
        }

        // DELETE /api/ComplementaryTaskCategory/{code}
        [HttpDelete("{code}")]
        public async Task<IActionResult> DeleteCategory(string code)
        {
            var deleted = await _categoryService.DeleteCategoryAsync(code);
            if (!deleted)
                return NotFound($"Category with code '{code}' not found.");

            return NoContent();
        }
    }
}
