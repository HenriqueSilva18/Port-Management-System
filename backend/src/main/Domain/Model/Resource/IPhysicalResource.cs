using Domain.Model.Shared;

namespace Domain.Model.Resource
{
    public interface IPhysicalResource
    {
        Identifier Code { get; }
        string Description { get; }
        ResourceType Type { get; }
        // Capacity semantics depend on Type (see below)
        int? ContainersPerHour { get; }   // For CRANE
        int? ContainersPerTrip { get; }   // For TRUCK
        double? AvgSpeedPerHour { get; }  // For TRUCK
        string? AssignedArea { get; }     // e.g., "Dock A", "Yard B" or null for mobile
        ResourceStatus Status { get; }    // Active, Inactive, Maintenance
        int SetupTimeSeconds { get; }     // stored internally in seconds
        IReadOnlyDictionary<string, int> RequiredStaff { get; }
        IReadOnlyCollection<OperationalWindow> OperationalWindows { get; }
        
    }

    public enum ResourceType { STS_CRANE = 1, YARD_CRANE = 2, TRUCK = 3 }
    public enum ResourceStatus { ACTIVE = 1, INACTIVE = 2, MAINTENANCE = 3 }
}