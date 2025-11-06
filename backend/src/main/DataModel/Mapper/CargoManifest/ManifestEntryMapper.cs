using DataModel.Model.CargoManifest;
using Domain.Factory.CargoManifest;
using Domain.Model.CargoManifest;
using System.Collections.Generic;
using System.Linq;

namespace DataModel.Mapper.CargoManifest
{
    // Mapper responsible for converting between ManifestEntry (Domain) and ManifestEntryDataModel (Persistence).
    public class ManifestEntryMapper
    {
        private readonly IManifestEntryFactory _factory;

        public ManifestEntryMapper(IManifestEntryFactory factory)
        {
            _factory = factory;
        }
        
        // Converts a ManifestEntryDataModel (persistence) to a ManifestEntry (domain).
        public ManifestEntry ToDomain(ManifestEntryDataModel dm)
        {
            if (dm == null) return null;

            // Use the factory to reconstruct the domain object, passing in the primitive values from the data model.
            return _factory.NewManifestEntry(
                dm.Id,
                dm.ManifestId,
                dm.Description,
                dm.ContainerISO,
                dm.CargoType,
                dm.Bay,
                dm.Row,
                dm.Tier
            );
        }
        
        // Converts an enumerable of DataModels to a list of Domain objects.
        public IEnumerable<ManifestEntry> ToDomain(IEnumerable<ManifestEntryDataModel> dms)
        {
            return dms?.Select(ToDomain).ToList();
        }
        
        // Converts a ManifestEntry (domain) to a ManifestEntryDataModel (persistence).
        public ManifestEntryDataModel ToDataModel(ManifestEntry domain)
        {
            if (domain == null) return null;
            
            // Uses the DataModel's constructor
            return new ManifestEntryDataModel(domain);
        }
    }
}