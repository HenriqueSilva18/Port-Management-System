namespace Domain.Factory.CargoManifest
{
    using Domain.Model.CargoManifest;
    using Domain.Model.Shared;
    
    // Concrete implementation of the IManifestFactory.
    public class ManifestFactory : IManifestFactory
    {
        // Creates a new Manifest aggregate instance.
        public Manifest NewManifest(string idValue, string notificationIdValue, string description, OperationType operationType)
        {
            // 1. Create Value Objects from primitives
            Identifier id = new Identifier(idValue);
            Identifier notificationId = new Identifier(notificationIdValue);
            
            // 2. Call the aggregate constructor
            return new Manifest(id, notificationId, description, operationType);
        }
    }
}