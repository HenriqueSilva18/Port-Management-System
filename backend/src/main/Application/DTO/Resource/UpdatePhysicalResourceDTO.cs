using System.Collections.Generic;

namespace Application.DTO.Resource
{
    public class UpdatePhysicalResourceDTO
    {
        public string Description { get; set; }
        public string Status { get; set; }
        public int SetupTimeMinutes { get; set; }

        public string? AssignedArea { get; set; }

        public int? ContainersPerHour { get; set; }
        public int? ContainersPerTrip { get; set; }
        public double? AvgSpeedPerHour { get; set; }

        public Dictionary<string, int>? RequiredStaff { get; set; }
        public List<OperationalWindowDTO>? OperationalWindows { get; set; }

        
        public string? StatusChangeReason { get; set; }
    }
}