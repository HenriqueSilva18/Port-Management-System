using System;
using System.ComponentModel.DataAnnotations;
using Domain.Model.Shared;

namespace Domain.Model.Resource
{
    public class ResourceStatusHistory
    {
        [Key]
        public Identifier Id { get; private set; }
        
        public Identifier ResourceCode { get; private set; }
        public ResourceStatus PreviousStatus { get; private set; }
        public ResourceStatus NewStatus { get; private set; }
        public string? Reason { get; private set; }
        public DateTime ChangedAt { get; private set; }

        // EF Core
        private ResourceStatusHistory() { }

        public ResourceStatusHistory(
            Identifier id,
            Identifier resourceCode,
            ResourceStatus previousStatus,
            ResourceStatus newStatus,
            string? reason)
        {
            Id = id ?? throw new ArgumentNullException(nameof(id));
            ResourceCode = resourceCode ?? throw new ArgumentNullException(nameof(resourceCode));
            PreviousStatus = previousStatus;
            NewStatus = newStatus;
            Reason = string.IsNullOrWhiteSpace(reason) ? null : reason.Trim();
            ChangedAt = DateTime.UtcNow;
        }

        public Identifier GetId() => Id;
    }
}