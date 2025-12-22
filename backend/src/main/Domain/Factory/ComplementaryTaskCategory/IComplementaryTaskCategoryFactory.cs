using Domain.Model.ComplementaryTaskCategory;

namespace Domain.Factory.ComplementaryTaskCategory
{
    public interface IComplementaryTaskCategoryFactory
    {
        Model.ComplementaryTaskCategory.ComplementaryTaskCategory Create(TaskCategoryCode code, string name, string description, int? defaultDurationMinutes = null);
    }
}
