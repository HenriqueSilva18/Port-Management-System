using System;
using System.Collections.Generic;
using System.Linq;
using Domain.Model.Resource;

namespace Application.DTO.Resource
{
    public class PhysicalResourceDTO
    {
        public string Code { get; set; }
        public string Description { get; set; }
        public string Type { get; set; }

        public int? ContainersPerHour { get; set; }
        public int? ContainersPerTrip { get; set; }
        public double? AvgSpeedPerHour { get; set; }

        public string? AssignedArea { get; set; }
        public string Status { get; set; }
        
        public int SetupTimeSeconds { get; set; }
        public string SetupTimeFormatted { get; set; }

        public List<string> RequiredQualifications { get; set; }

        public static PhysicalResourceDTO FromDomain(PhysicalResource domain)
        {
            return new PhysicalResourceDTO
            {
                Code = domain.Code.Value,
                Description = domain.Description,
                Type = domain.Type.ToString(),
                ContainersPerHour = domain.ContainersPerHour,
                ContainersPerTrip = domain.ContainersPerTrip,
                AvgSpeedPerHour = domain.AvgSpeedPerHour,
                AssignedArea = domain.AssignedArea,
                Status = domain.Status.ToString(),
                SetupTimeSeconds = domain.SetupTimeSeconds,
                SetupTimeFormatted = FormatDuration(domain.SetupTimeSeconds),
                RequiredQualifications = domain.RequiredQualifications.ToList()
            };
        }

        private static string FormatDuration(int seconds)
        {
            var ts = TimeSpan.FromSeconds(seconds);
            if (ts.TotalHours >= 1)
                return $"{(int)ts.TotalHours}h {ts.Minutes}m";
            if (ts.Minutes >= 1)
                return $"{ts.Minutes}m {ts.Seconds}s";
            return $"{ts.Seconds}s";
        }
    }
}