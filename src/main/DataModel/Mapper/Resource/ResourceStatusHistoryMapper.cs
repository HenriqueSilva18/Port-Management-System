using DataModel.Model.Resource;
using Domain.Model.Resource;
using Domain.Model.Shared;

namespace DataModel.Mapper.Resource
{
    public class ResourceStatusHistoryMapper
    {
        public static ResourceStatusHistory ToDomain(ResourceStatusHistoryDataModel dm)
        {
            return new ResourceStatusHistory(
                new Identifier(dm.Id),
                new Identifier(dm.ResourceCode),
                (ResourceStatus)dm.PreviousStatus,
                (ResourceStatus)dm.NewStatus,
                dm.Reason);
        }

        public static ResourceStatusHistoryDataModel ToDataModel(ResourceStatusHistory domain)
        {
            return new ResourceStatusHistoryDataModel
            {
                Id = domain.Id.Value,
                ResourceCode = domain.ResourceCode.Value,
                PreviousStatus = (int)domain.PreviousStatus,
                NewStatus = (int)domain.NewStatus,
                Reason = domain.Reason,
                ChangedAt = domain.ChangedAt
            };
        }
    }
}