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
        
        public int SetupTimeMinutes { get; set; }
        public string SetupTimeFormatted { get; set; }

        public Dictionary<string, int> RequiredStaff { get; set; }
        public List<OperationalWindowDTO> OperationalWindows { get; set; }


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
                SetupTimeMinutes  = domain.SetupTimeSeconds / 60,
                SetupTimeFormatted = FormatDuration(domain.SetupTimeSeconds),
                RequiredStaff = domain.RequiredStaff.ToDictionary(q => q.Key, q => q.Value),
                OperationalWindows = domain.OperationalWindows
                .Select(ow => new OperationalWindowDTO
                {
                    Day = ow.Day.ToString(),
                    StartTime = ow.Start.ToString(@"hh\:mm"),
                    EndTime = ow.End.ToString(@"hh\:mm")
                })
                .ToList()
            };
        }

        private static string FormatDuration(int seconds)
        {
            var ts = TimeSpan.FromSeconds(seconds);
            if (ts.TotalHours >= 1)
                return $"{(int)ts.TotalHours}h {ts.Minutes}m";
            if (ts.Minutes >= 1)
                return $"{ts.Minutes}m";
            return $"{ts.Seconds}s";
        }
    }
}