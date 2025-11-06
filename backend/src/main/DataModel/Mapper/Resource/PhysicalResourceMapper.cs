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
            var qualifications = dm.RequiredQualifications?.Select(q => q.Code).ToList();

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
                qualifications);
        }

        public static PhysicalResourceDataModel ToDataModel(PhysicalResource domain)
        {
            return new PhysicalResourceDataModel
            {
                Code = domain.Code.Value,
                Description = domain.Description,
                Type = (int)domain.Type,
                ContainersPerHour = domain.ContainersPerHour,
                ContainersPerTrip = domain.ContainersPerTrip,
                AvgSpeedPerHour = domain.AvgSpeedPerHour,
                AssignedArea = domain.AssignedArea,
                Status = (int)domain.Status,
                SetupTimeSeconds = domain.SetupTimeSeconds
            };
        }
    }
}