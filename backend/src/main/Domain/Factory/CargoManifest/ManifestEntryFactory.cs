namespace Domain.Factory.CargoManifest
{
    using Domain.Model.CargoManifest;
    using Domain.Model.Shared;
    
    // Concrete implementation of the IManifestEntryFactory.
    public class ManifestEntryFactory : IManifestEntryFactory
    {
        // Creates a new ManifestEntry entity instance.
        public ManifestEntry NewManifestEntry(string idValue, string manifestIdValue, string description, 
            string containerISOValue, CargoType cargoType, int bay, int row, int tier)
        {
            // 1. Create Value Objects from primitives
            Identifier id = new Identifier(idValue);
            Identifier manifestId = new Identifier(manifestIdValue);
            ContainerISO containerISO = new ContainerISO(containerISOValue);
            Position position = new Position(bay, row, tier);
            
            // 2. Call the entity constructor
            return new ManifestEntry(
                id, 
                manifestId, 
                description, 
                containerISO, 
                cargoType, 
                position
            );
        }
    }
}