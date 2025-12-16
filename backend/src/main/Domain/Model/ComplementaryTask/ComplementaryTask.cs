using System;

namespace Domain.Model.ComplementaryTask
{
    public class ComplementaryTask
    {
        public Guid Id { get; private set; }
        public string VisitExecutionId { get; private set; }
        public Guid CategoryId { get; private set; }
        public string Responsible { get; private set; }
        public DateTime StartTime { get; private set; }
        public DateTime EndTime { get; private set; }
        public TaskStatus Status { get; private set; }
        public TaskImpact Impact { get; private set; }
        public DateTime CreatedAt { get; private set; }

        private ComplementaryTask()
        {
            // Only for EF Core
        }

        public ComplementaryTask(string visitExecutionId, Guid categoryId, string responsible, DateTime startTime, DateTime endTime, TaskImpact impact)
        {
            if (string.IsNullOrWhiteSpace(visitExecutionId))
                throw new ArgumentException("Visit Execution ID cannot be empty."); 
            if (categoryId == Guid.Empty)
                throw new ArgumentException("Category ID cannot be empty.");
            if (string.IsNullOrWhiteSpace(responsible))
                throw new ArgumentException("Responsible cannot be empty.");
            if (endTime <= startTime)
                throw new ArgumentException("End time must be after start time.");

            Id = Guid.NewGuid();
            VisitExecutionId = visitExecutionId;
            CategoryId = categoryId;
            Responsible = responsible;
            StartTime = startTime;
            EndTime = endTime;
            Impact = impact;
            Status = TaskStatus.Planned;
            CreatedAt = DateTime.UtcNow;
        }

        public void AssignStatus(TaskStatus status)
        {
            Status = status;
        }
    }

    public enum TaskStatus
    {
        Planned,
        Ongoing,
        Completed,
        Cancelled
    }

    public enum TaskImpact
    {
        Parallel,
        Suspend
    }
}
