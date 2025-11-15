using System.Linq;
using DataModel.Model.Resource;
using Domain.Model.Resource;
using Domain.Model.Shared;

namespace DataModel.Mapper.Resource
{
    public class PhysicalResourceMapper
    {
        public static PhysicalResource ToDomain(PhysicalResourceDataModel dm)
        {
            var staff = dm.RequiredStaff?
                .ToDictionary(
                    x => x.QualificationCode,
                    x => x.Count
                ) ?? new Dictionary<string, int>();
            
            var windows = dm.OperationalWindows?
                .Select(ow => new OperationalWindow(
                    (DayOfWeek)ow.DayOfWeek,
                    TimeSpan.FromMinutes(ow.StartMinutes),
                    TimeSpan.FromMinutes(ow.EndMinutes)))
                .ToList();

            return new PhysicalResource(
                new Identifier(dm.Code),
                dm.Description,
                (ResourceType)dm.Type,
                dm.ContainersPerHour,
                dm.ContainersPerTrip,
                dm.AvgSpeedPerHour,
                dm.AssignedArea,
                (ResourceStatus)dm.Status,
                dm.SetupTimeSeconds,
                staff,
                windows);

        }

        public static PhysicalResourceDataModel ToDataModel(PhysicalResource domain)
        {
            var dm = new PhysicalResourceDataModel
            {
                Code = domain.Code.Value,
                Description = domain.Description,
                Type = (int)domain.Type,
                ContainersPerHour = domain.ContainersPerHour,
                ContainersPerTrip = domain.ContainersPerTrip,
                AvgSpeedPerHour = domain.AvgSpeedPerHour,
                AssignedArea = domain.AssignedArea,
                Status = (int)domain.Status,
                SetupTimeSeconds = domain.SetupTimeSeconds,
                RequiredStaff = domain.RequiredStaff
                    .Select(kvp => new PhysicalResourceRequiredStaffDataModel
                    {
                        ResourceCode = domain.Code.Value,
                        QualificationCode = kvp.Key,
                        Count = kvp.Value
                    })
                    .ToList(),
                OperationalWindows = domain.OperationalWindows
                    .Select(ow => new PhysicalResourceOperationalWindowDataModel
                    {
                        ResourceCode = domain.Code.Value,
                        DayOfWeek = (int)ow.Day,
                        StartMinutes = (int)ow.Start.TotalMinutes,
                        EndMinutes = (int)ow.End.TotalMinutes
                    })
                    .ToList()
            };

            return dm;

        }
    }
}