namespace Domain.Model.StorageArea
{
    public interface IStorageArea : IAggregateRoot
    {
        long Id { get; }
        string Name { get; set; }
        string Location { get; set; }
    }
}