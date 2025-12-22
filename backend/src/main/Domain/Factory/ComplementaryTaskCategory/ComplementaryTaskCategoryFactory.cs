using Domain.Model.ComplementaryTaskCategory;

namespace Domain.Factory.ComplementaryTaskCategory
{
    public class ComplementaryTaskCategoryFactory : IComplementaryTaskCategoryFactory
    {
        public Model.ComplementaryTaskCategory.ComplementaryTaskCategory Create(TaskCategoryCode code, string name, string description, int? defaultDurationMinutes = null)
        {
            return new Model.ComplementaryTaskCategory.ComplementaryTaskCategory(code, name, description, defaultDurationMinutes);
        }
    }
}
