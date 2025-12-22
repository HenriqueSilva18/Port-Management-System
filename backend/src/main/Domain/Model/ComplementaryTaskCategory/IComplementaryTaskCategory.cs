namespace Domain.Model.ComplementaryTaskCategory
{
    public interface IComplementaryTaskCategory
    {
        TaskCategoryCode Code { get; }
        string Name { get; }
        string Description { get; }
        int? DefaultDurationMinutes { get; }
    }
}
