using System;
using Domain.Model.Resource;

namespace Application.DTO.Resource
{
    public class ResourceStatusHistoryDTO
    {
        public string Id { get; set; }
        public string ResourceCode { get; set; }
        public string PreviousStatus { get; set; }
        public string NewStatus { get; set; }
        public string? Reason { get; set; }
        public DateTime ChangedAt { get; set; }

        public static ResourceStatusHistoryDTO FromDomain(ResourceStatusHistory domain)
        {
            return new ResourceStatusHistoryDTO
            {
                Id = domain.Id.Value,
                ResourceCode = domain.ResourceCode.Value,
                PreviousStatus = domain.PreviousStatus.ToString(),
                NewStatus = domain.NewStatus.ToString(),
                Reason = domain.Reason,
                ChangedAt = domain.ChangedAt
            };
        }
    }
}