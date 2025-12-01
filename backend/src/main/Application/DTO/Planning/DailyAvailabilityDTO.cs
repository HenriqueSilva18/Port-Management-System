using System;
using System.Collections.Generic;

namespace Application.DTO.Planning
{
    public class DailyAvailabilityDTO
    {
        public DateTime Date { get; set; }
        public List<AvailableStaffDTO> AvailableStaff { get; set; }
        public List<AvailableCraneDTO> AvailableCranes { get; set; }
        public List<ApprovedVesselDTO> ApprovedVessels { get; set; }

        public DailyAvailabilityDTO()
        {
            AvailableStaff = new List<AvailableStaffDTO>();
            AvailableCranes = new List<AvailableCraneDTO>();
            ApprovedVessels = new List<ApprovedVesselDTO>();
        }
    }

    public class AvailableStaffDTO
    {
        public string Id { get; set; }
        public string HoursArrival { get; set; }
        public string HoursDeparture { get; set; }
    }

    public class AvailableCraneDTO
    {
        public string Id { get; set; }
        public string AssignedDock { get; set; }
        public string HoursArrival { get; set; }
        public string HoursDeparture { get; set; }
        public int? ContainerPerHour { get; set; }
    }

    public class ApprovedVesselDTO
    {
        public string VesselIMO { get; set; }
        public string AssignedDock { get; set; }
        public DateTime HoursArrival { get; set; }
        public DateTime ExpectedDeparture { get; set; }
        public int ContainersUnload { get; set; }
        public int ContainersLoad { get; set; }
    }
}
