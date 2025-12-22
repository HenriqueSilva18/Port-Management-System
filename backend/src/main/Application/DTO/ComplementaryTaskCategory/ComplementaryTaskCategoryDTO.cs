using System.Collections.Generic;
using System.Linq;
using Domain.Model.ComplementaryTaskCategory;

namespace Application.DTO.ComplementaryTaskCategory
{
    public class ComplementaryTaskCategoryDTO
    {
        public string Code { get; set; }
        public string Name { get; set; }
        public string Description { get; set; }
        public int? DefaultDurationMinutes { get; set; }

        public static ComplementaryTaskCategoryDTO ToDTO(IComplementaryTaskCategory category)
        {
            return new ComplementaryTaskCategoryDTO
            {
                Code = category.Code.Value,
                Name = category.Name,
                Description = category.Description,
                DefaultDurationMinutes = category.DefaultDurationMinutes
            };
        }

        public static IEnumerable<ComplementaryTaskCategoryDTO> ToDTO(IEnumerable<IComplementaryTaskCategory> categories)
        {
            return categories.Select(c => ToDTO(c));
        }
    }
}
