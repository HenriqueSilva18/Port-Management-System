using System;

namespace Application.DTO.ComplementaryTask
{
    public class ComplementaryTaskDTO
    {
        public Guid Id { get; set; }
        public string VisitExecutionId { get; set; }
        public Guid CategoryId { get; set; }
        public string CategoryName { get; set; }
        public string Responsible { get; set; }
        public DateTime StartTime { get; set; }
        public DateTime EndTime { get; set; }
        public string Status { get; set; }
        public string Impact { get; set; }
    }

    public class CreateTaskDTO
    {
        public string VisitExecutionId { get; set; }
        public Guid CategoryId { get; set; }
        public string Responsible { get; set; }
        public DateTime StartTime { get; set; }
        public DateTime EndTime { get; set; } // "Parallel" or "Suspend"
        public string Impact { get; set; } // "Parallel" or "Suspend"
    }

    public class UpdateTaskDTO
    {
        public DateTime? StartTime { get; set; }
        public DateTime? EndTime { get; set; }
        public string Status { get; set; }
        public string Impact { get; set; }
    }

    public class CategoryDTO
    {
        public Guid Id { get; set; }
        public string Name { get; set; }
    }
}
