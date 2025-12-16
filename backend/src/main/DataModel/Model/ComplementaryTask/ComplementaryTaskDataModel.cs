using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using Domain.Model.ComplementaryTask;

namespace DataModel.Model.ComplementaryTask
{
    public class ComplementaryTaskDataModel
    {
        [Key]
        public string Id { get; set; }

        [Required]
        public string VisitExecutionId { get; set; }

        [Required]
        public string CategoryId { get; set; }

        [Required]
        public string Responsible { get; set; }

        [Required]
        public DateTime StartTime { get; set; }

        public DateTime EndTime { get; set; }

        [Required]
        public string Status { get; set; }

        [Required]
        public string Impact { get; set; }

        public DateTime CreatedAt { get; set; }

        // Navigation Properties can be added here if needed, but keeping it simple for now matching DDD approach
        // public virtual VisitExecutionDataModel VisitExecution { get; set; }
        // public virtual ComplementaryTaskCategoryDataModel Category { get; set; }

        public ComplementaryTaskDataModel() { }

        public ComplementaryTaskDataModel(Domain.Model.ComplementaryTask.ComplementaryTask task)
        {
            Id = task.Id.ToString();
            VisitExecutionId = task.VisitExecutionId;
            CategoryId = task.CategoryId.ToString();
            Responsible = task.Responsible;
            StartTime = task.StartTime;
            EndTime = task.EndTime;
            Status = task.Status.ToString();
            Impact = task.Impact.ToString();
            CreatedAt = task.CreatedAt;
        }

        public Domain.Model.ComplementaryTask.ComplementaryTask ToDomain()
        {
            // Note: DDD requires using the constructor/factory. 
            // We might need to bypass private setters or use reflection if the constructor validation is strict.
            // However, the domain constructor assumes "Planned" status initially. 
            // Reconstitution usually requires a simplified constructor or setting properties.
            // For now, I will use the constructor and then "AssignStatus".
            
            // Parsing enums
            Enum.TryParse(Impact, out TaskImpact impactEnum);
            Enum.TryParse(Status, out Domain.Model.ComplementaryTask.TaskStatus statusEnum);

            var task = new Domain.Model.ComplementaryTask.ComplementaryTask(
                VisitExecutionId,
                Guid.Parse(CategoryId),
                Responsible,
                StartTime,
                EndTime,
                impactEnum
            );
            
            // Restore ID and Status (via reflection or specific method if needed, but let's assume AssignStatus handles one part)
            // Ideally we should have a "Restore" factory or internal constructor.
            // For simplicity in this vertical slice, I'll rely on the public method.
            
            task.AssignStatus(statusEnum);
            
            // For ID: Id is private set.
            // We need to set the Guid via reflection.
            typeof(Domain.Model.ComplementaryTask.ComplementaryTask).GetProperty("Id").SetValue(task, Guid.Parse(Id));

            return task;
        }
    }
}
