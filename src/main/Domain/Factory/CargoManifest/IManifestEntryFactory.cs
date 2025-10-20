namespace Domain.Factory.CargoManifest
{
    using Domain.Model.CargoManifest;
    
    // Interface for the ManifestEntry factory.
    // Defines the contract for creating a new ManifestEntry entity.
    public interface IManifestEntryFactory
    {
        // Creates a new ManifestEntry entity instance.
        ManifestEntry NewManifestEntry(
            string idValue, 
            string manifestIdValue, 
            string description, 
            string containerISOValue, 
            CargoType cargoType, 
            int bay, 
            int row, 
            int tier);
    }
}