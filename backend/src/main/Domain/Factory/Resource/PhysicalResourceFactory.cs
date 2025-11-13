using System.Collections.Generic;
using Domain.Model.Resource;
using Domain.Model.Shared;

namespace Domain.Factory.Resource
{
    public class PhysicalResourceFactory : IPhysicalResourceFactory
    {
        public PhysicalResource Create(
            Identifier code,
            string description,
            ResourceType type,
            int? containersPerHour,
            int? containersPerTrip,
            double? avgSpeedPerHour,
            string? assignedArea,
            ResourceStatus status,
            int setupTimeSeconds,
            IDictionary<string,int>? requiredStaff,
            IEnumerable<OperationalWindow>? operationalWindows)
        {
            return new PhysicalResource(
                code,
                description,
                type,
                containersPerHour,
                containersPerTrip,
                avgSpeedPerHour,
                assignedArea,
                status,
                setupTimeSeconds,
                requiredStaff,
                operationalWindows);
        }

    }
}