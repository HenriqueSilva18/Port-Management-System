using Microsoft.AspNetCore.Mvc;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Application.DTO.Planning;
using Application.Services.HumanResource;
using Application.Services.Resource;
using Application.Services.VisitNotification;
using Application.Services.CargoManifest;
using Domain.Model.VisitNotification;
using Domain.Model.CargoManifest;

namespace WebApi.Controllers.Planning
{
    [Route("api/[controller]")]
    [ApiController]
    public class PlanningController : ControllerBase
    {
        private readonly IStaffMemberService _staffService;
        private readonly IPhysicalResourceService _resourceService;
        private readonly INotificationService _notificationService;
        private readonly IManifestService _manifestService;

        public PlanningController(
            IStaffMemberService staffService,
            IPhysicalResourceService resourceService,
            INotificationService notificationService,
            IManifestService manifestService)
        {
            _staffService = staffService;
            _resourceService = resourceService;
            _notificationService = notificationService;
            _manifestService = manifestService;
        }

        [HttpGet("daily-availability")]
        public async Task<ActionResult<DailyAvailabilityDTO>> GetDailyAvailability([FromQuery] DateTime date)
        {
            var result = new DailyAvailabilityDTO { Date = date };
            var dayOfWeek = date.DayOfWeek.ToString();

            // 1. Staff
            var allStaff = await _staffService.GetAllAsync();
            foreach (var staff in allStaff)
            {
                var window = staff.OperationalWindows.FirstOrDefault(w => w.Day == dayOfWeek);
                if (window != null)
                {
                    result.AvailableStaff.Add(new AvailableStaffDTO
                    {
                        Id = staff.MecanographicNumber,
                        HoursArrival = window.StartTime,
                        HoursDeparture = window.EndTime
                    });
                }
            }

            // 2. Cranes (STS_CRANE)
            // Search for STS_CRANE that are ACTIVE
            var cranes = await _resourceService.SearchAsync(null, null, "STS_CRANE", "ACTIVE");
            
            foreach (var crane in cranes)
            {
                 var window = crane.OperationalWindows.FirstOrDefault(w => w.Day == dayOfWeek);
                 if (window != null)
                 {
                     result.AvailableCranes.Add(new AvailableCraneDTO
                     {
                         Id = crane.Code,
                         AssignedDock = crane.AssignedArea,
                         HoursArrival = window.StartTime,
                         HoursDeparture = window.EndTime,
                         ContainerPerHour = crane.ContainersPerHour
                     });
                 }
            }

            // 3. Vessels (Notifications)
            // Find notifications that are APPROVED and active on the given date.
            // We search for notifications where the visit interval overlaps with the given date.
            // We pass the date as both start and end to find notifications active on that specific day.
            // Note: Depending on repository implementation, this might need adjustment, 
            // but typically this finds notifications overlapping the range.
            var notifications = await _notificationService.FindNotificationsByCriteriaAsync(
                status: NotificationStatus.APPROVED,
                startDate: date.Date,
                endDate: date.Date.AddDays(1).AddTicks(-1)
            );
            
            foreach (var notif in notifications)
            {
                var manifests = await _manifestService.GetByNotificationIdAsync(notif.Id);
                
                int unload = manifests.Where(m => m.OperationType == OperationType.UNLOADING)
                                      .Sum(m => m.ManifestEntries.Count);
                int load = manifests.Where(m => m.OperationType == OperationType.LOADING)
                                    .Sum(m => m.ManifestEntries.Count);

                result.ApprovedVessels.Add(new ApprovedVesselDTO
                {
                    VesselIMO = notif.VesselIMO,
                    AssignedDock = notif.AssignedDock,
                    HoursArrival = notif.ExpectedArrival,
                    ExpectedDeparture = notif.ExpectedDeparture,
                    ContainersUnload = unload,
                    ContainersLoad = load
                });
            }

            return Ok(result);
        }
    }
}
