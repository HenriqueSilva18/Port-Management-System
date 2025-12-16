using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Application.DTO.ComplementaryTask;
using DataModel.UnitOfWork;
using Domain.Model.ComplementaryTask;
using TaskStatus = Domain.Model.ComplementaryTask.TaskStatus;

namespace Application.Services.ComplementaryTask
{
    public class ComplementaryTaskService : IComplementaryTaskService
    {
        private readonly IUnitOfWork _unitOfWork;

        public ComplementaryTaskService(IUnitOfWork unitOfWork)
        {
            _unitOfWork = unitOfWork;
        }

        public async Task<ComplementaryTaskDTO> CreateTaskAsync(CreateTaskDTO dto)
        {
            // Validate Category
            var category = await _unitOfWork.ComplementaryTasks.GetCategoryByIdAsync(dto.CategoryId);
            if (category == null)
            {
                throw new ArgumentException("Invalid Category ID");
            }

            // Parse Impact
            if (!Enum.TryParse<TaskImpact>(dto.Impact, true, out var impact))
            {
                throw new ArgumentException("Invalid Impact type");
            }

            var task = new Domain.Model.ComplementaryTask.ComplementaryTask(
                dto.VisitExecutionId,
                dto.CategoryId,
                dto.Responsible,
                dto.StartTime,
                dto.EndTime,
                impact
            );

            await _unitOfWork.ComplementaryTasks.AddAsync(task);
            await _unitOfWork.CompleteAsync();

            return ToDTO(task, category.Name);
        }

        public async Task<List<ComplementaryTaskDTO>> GetTasksByVisitAsync(string visitExecutionId)
        {
            var tasks = await _unitOfWork.ComplementaryTasks.GetByVisitAsync(visitExecutionId);
            
            // Optimization: Load categories in bulk or cache them. simpler here to fetch all.
            var categories = await _unitOfWork.ComplementaryTasks.GetAllCategoriesAsync();
            var catMap = categories.ToDictionary(c => c.Id, c => c.Name);

            return tasks.Select(t => ToDTO(t, catMap.ContainsKey(t.CategoryId) ? catMap[t.CategoryId] : "Unknown")).ToList();
        }

        public async Task<List<CategoryDTO>> GetAllCategoriesAsync()
        {
            var categories = await _unitOfWork.ComplementaryTasks.GetAllCategoriesAsync();
            return categories.Select(c => new CategoryDTO { Id = c.Id, Name = c.Name }).ToList();
        }

        public async Task<ComplementaryTaskDTO> UpdateTaskAsync(Guid id, UpdateTaskDTO dto)
        {
            var task = await _unitOfWork.ComplementaryTasks.GetByIdAsync(id);
            if (task == null) throw new ArgumentException("Task not found");

            if (dto.Status != null && Enum.TryParse<TaskStatus>(dto.Status, true, out var status))
            {
                task.AssignStatus(status);
            }
            
            // Update logic for other fields could go here if the Domain allows modification.
            // For now, only status is explicitly mutable in the simplified Domain I wrote.
            // If I need to update times, I should add methods to the Domain entity.
            // Let's assume for now the user mainly updates Status.

            // Explicitly call Update on repository to persist changes via DataModel
            _unitOfWork.ComplementaryTasks.Update(task);

            await _unitOfWork.CompleteAsync();
            
            var category = await _unitOfWork.ComplementaryTasks.GetCategoryByIdAsync(task.CategoryId);
            return ToDTO(task, category?.Name);
        }

        private ComplementaryTaskDTO ToDTO(Domain.Model.ComplementaryTask.ComplementaryTask task, string categoryName)
        {
            return new ComplementaryTaskDTO
            {
                Id = task.Id,
                VisitExecutionId = task.VisitExecutionId,
                CategoryId = task.CategoryId,
                CategoryName = categoryName,
                Responsible = task.Responsible,
                StartTime = task.StartTime,
                EndTime = task.EndTime,
                Status = task.Status.ToString(),
                Impact = task.Impact.ToString()
            };
        }
    }
}
