using DataModel.Model.ComplementaryTaskCategory;
using Domain.Model.ComplementaryTaskCategory;
using System.Collections.Generic;
using System.Linq;

using DomainCategory = Domain.Model.ComplementaryTaskCategory.ComplementaryTaskCategory;

namespace DataModel.Mapper.ComplementaryTaskCategory
{
    public class ComplementaryTaskCategoryMapper
    {
        public static DomainCategory ToDomain(ComplementaryTaskCategoryDataModel dataModel)
        {
            if (dataModel == null)
                return null;

            return new DomainCategory(
                new TaskCategoryCode(dataModel.Code),
                dataModel.Name,
                dataModel.Description,
                dataModel.DefaultDurationMinutes
            );
        }

        public static ComplementaryTaskCategoryDataModel ToDataModel(DomainCategory domain)
        {
            if (domain == null)
                return null;

            return new ComplementaryTaskCategoryDataModel
            {
                Code = domain.Code.Value,
                Name = domain.Name,
                Description = domain.Description,
                DefaultDurationMinutes = domain.DefaultDurationMinutes
            };
        }

        public static IEnumerable<DomainCategory> ToDomainList(IEnumerable<ComplementaryTaskCategoryDataModel> dataModels)
        {
            return dataModels.Select(ToDomain);
        }
    }
}
