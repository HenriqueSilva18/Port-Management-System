using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using Domain.Model.Shared;

namespace Domain.Model.Resource
{
    public class PhysicalResource : IPhysicalResource
    {
        [Key]
        public Identifier Code { get; private set; }
        public string Description { get; private set; }
        public ResourceType Type { get; private set; }

        // Capacity semantics
        public int? ContainersPerHour { get; private set; }   // CRANE
        public int? ContainersPerTrip { get; private set; }   // TRUCK
        public double? AvgSpeedPerHour { get; private set; }  // TRUCK

        public string? AssignedArea { get; private set; }     // only for fixed resources
        public ResourceStatus Status { get; private set; }
        public int SetupTimeSeconds { get; private set; }

        private readonly List<string> _requiredQualifications = new();
        public IReadOnlyCollection<string> RequiredQualifications => _requiredQualifications.AsReadOnly();

        // EF Core
        private PhysicalResource() { }

        public PhysicalResource(
            Identifier code, string description, ResourceType type,
            int? containersPerHour, int? containersPerTrip, double? avgSpeedPerHour,
            string? assignedArea, ResourceStatus status, int setupTimeSeconds,
            IEnumerable<string>? requiredQualifications)
        {
            ValidateCode(code);
            ValidateDescription(description);
            ValidateSetupTimeSeconds(setupTimeSeconds);
            ValidateStatus(status);
            ValidateCapacityByType(type, containersPerHour, containersPerTrip, avgSpeedPerHour);
            ValidateAssignedArea(type, assignedArea);

            Code = code;
            Description = description.Trim();
            Type = type;
            
            if (type == ResourceType.CRANE)
            {
                ContainersPerHour = containersPerHour;
                ContainersPerTrip = null;
                AvgSpeedPerHour = null;
            }
            else if (type == ResourceType.TRUCK)
            {
                ContainersPerTrip = containersPerTrip;
                AvgSpeedPerHour = avgSpeedPerHour;
                ContainersPerHour = null;
            }

            AssignedArea = string.IsNullOrWhiteSpace(assignedArea) ? null : assignedArea.Trim();
            Status = status;
            SetupTimeSeconds = setupTimeSeconds;

            if (requiredQualifications != null)
            {
                foreach (var q in requiredQualifications)
                {
                    if (string.IsNullOrWhiteSpace(q))
                        throw new ArgumentException("Qualification code cannot be empty.");
                    _requiredQualifications.Add(q.Trim());
                }
            }
        }

        public void Update(
            string description, ResourceStatus status, int setupTimeSeconds,
            string? assignedArea,
            int? containersPerHour, int? containersPerTrip, double? avgSpeedPerHour,
            IEnumerable<string>? requiredQualifications)
        {
            ValidateDescription(description);
            ValidateStatus(status);
            ValidateSetupTimeSeconds(setupTimeSeconds);
            ValidateCapacityByType(Type, containersPerHour, containersPerTrip, avgSpeedPerHour);
            ValidateAssignedArea(Type, assignedArea);

            if (Type == ResourceType.CRANE)
            {
                ContainersPerHour = containersPerHour;
                ContainersPerTrip = null;
                AvgSpeedPerHour = null;
            }
            else
            {
                ContainersPerTrip = containersPerTrip;
                AvgSpeedPerHour = avgSpeedPerHour;
                ContainersPerHour = null;
            }

            Description = description.Trim();
            SetupTimeSeconds = setupTimeSeconds;
            AssignedArea = string.IsNullOrWhiteSpace(assignedArea) ? null : assignedArea.Trim();
            Status = status;

            _requiredQualifications.Clear();
            if (requiredQualifications != null)
            {
                foreach (var q in requiredQualifications)
                {
                    if (string.IsNullOrWhiteSpace(q))
                        throw new ArgumentException("Qualification code cannot be empty.");
                    _requiredQualifications.Add(q.Trim());
                }
            }
        }

        public void ChangeStatus(ResourceStatus newStatus)
        {
            ValidateStatus(newStatus);
            Status = newStatus;
        }

        public Identifier GetId() => Code;

        private static void ValidateCode(Identifier code)
        {
            if (code is null) throw new ArgumentException("Code is required.");
            var v = code.Value?.Trim();
            if (string.IsNullOrWhiteSpace(v))
                throw new ArgumentException("Code cannot be empty.");
        }

        private static void ValidateDescription(string description)
        {
            if (string.IsNullOrWhiteSpace(description))
                throw new ArgumentException("Description cannot be empty.");
            if (description.Length > 255)
                throw new ArgumentException("Description must be ≤ 255 characters.");
        }

        private static void ValidateSetupTimeSeconds(int seconds)
        {
            if (seconds < 0) throw new ArgumentException("Setup time cannot be negative.");
        }

        private static void ValidateStatus(ResourceStatus status)
        {
            if (!Enum.IsDefined(typeof(ResourceStatus), status))
                throw new ArgumentException("Invalid status.");
        }

        private static void ValidateCapacityByType(
            ResourceType type,
            int? containersPerHour,
            int? containersPerTrip,
            double? avgSpeedPerHour)
        {
            if (type == ResourceType.CRANE)
            {
                if (containersPerHour is null || containersPerHour <= 0)
                    throw new ArgumentException("CRANE requires positive ContainersPerHour.");
                if (containersPerHour > 1000)
                    throw new ArgumentException("ContainersPerHour value seems unrealistic (max: 1000).");
            }
            else if (type == ResourceType.TRUCK)
            {
                if (containersPerTrip is null || containersPerTrip <= 0)
                    throw new ArgumentException("TRUCK requires positive ContainersPerTrip.");
                if (containersPerTrip > 10)
                    throw new ArgumentException("ContainersPerTrip value seems unrealistic (max: 10).");
                if (avgSpeedPerHour is null || avgSpeedPerHour <= 0)
                    throw new ArgumentException("TRUCK requires positive AvgSpeedPerHour.");
                if (avgSpeedPerHour > 200)
                    throw new ArgumentException("AvgSpeedPerHour value seems unrealistic (max: 200 km/h).");
            }
            else
            {
                throw new ArgumentException("Unsupported resource type.");
            }
        }

        private static void ValidateAssignedArea(ResourceType type, string? area)
        {
            if (type == ResourceType.TRUCK && !string.IsNullOrWhiteSpace(area))
                throw new ArgumentException("TRUCK resources are mobile and cannot have an assigned area.");
        }
    }
}