using System;
using System.ComponentModel.DataAnnotations;
using Domain.Model.ComplementaryTask;

namespace DataModel.Model.ComplementaryTask
{
    public class ComplementaryTaskCategoryDataModel
    {
        [Key]
        public string Id { get; set; }

        [Required]
        public string Name { get; set; }

        public ComplementaryTaskCategoryDataModel() { }

        public ComplementaryTaskCategoryDataModel(ComplementaryTaskCategory category)
        {
            Id = category.Id.ToString();
            Name = category.Name;
        }

        public ComplementaryTaskCategory ToDomain()
        {
            var category = new ComplementaryTaskCategory(Name);
            typeof(ComplementaryTaskCategory).GetProperty("Id").SetValue(category, Guid.Parse(Id));
            return category;
        }
    }
}
