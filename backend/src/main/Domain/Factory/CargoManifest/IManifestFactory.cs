namespace Domain.Factory.CargoManifest
{
    using Domain.Model.CargoManifest;
    
    // Interface for the Manifest factory.
    // Defines the contract for creating a new Manifest aggregate root.
    public interface IManifestFactory
    {
        // Creates a new Manifest aggregate instance.
        Manifest NewManifest(
            string idValue,
            string notificationIdValue,
            string description,
            OperationType operationType);
    }
}