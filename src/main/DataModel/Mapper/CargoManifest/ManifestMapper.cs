using DataModel.Model.CargoManifest;
using Domain.Factory.CargoManifest;
using Domain.Model.CargoManifest;
using System.Collections.Generic;
using System.Linq;

namespace DataModel.Mapper.CargoManifest
{
    // Mapper responsible for converting between Manifest (Domain Aggregate) and ManifestDataModel (Persistence).
    public class ManifestMapper
    {
        private readonly IManifestFactory _manifestFactory;
        private readonly ManifestEntryMapper _entryMapper;

        public ManifestMapper(IManifestFactory manifestFactory, ManifestEntryMapper entryMapper)
        {
            _manifestFactory = manifestFactory;
            _entryMapper = entryMapper;
        }
        
        // Converts a ManifestDataModel (persistence) to a Manifest (domain aggregate).
        public Manifest ToDomain(ManifestDataModel dm)
        {
            if (dm == null) return null;

            // 1. Create the aggregate root using the factory
            Manifest manifest = _manifestFactory.NewManifest(
                dm.Id,
                dm.NotificationId,
                dm.Description,
                dm.OperationType
            );
            
            // 2. Populate the child collection
            if (dm.ManifestEntries != null)
            {
                foreach (var entryDM in dm.ManifestEntries)
                {
                    ManifestEntry entryDomain = _entryMapper.ToDomain(entryDM);
                    
                    // This call re-populate the aggregate's internal list
                    manifest.AddManifestEntry(entryDomain);
                }
            }

            return manifest;
        }
        
        // Converts an enumerable of DataModels to a list of Domain aggregates.
        public IEnumerable<Manifest> ToDomain(IEnumerable<ManifestDataModel> dms)
        {
            return dms?.Select(ToDomain).ToList();
        }
        
        // Converts a Manifest (domain aggregate) to a ManifestDataModel (persistence).
        public ManifestDataModel ToDataModel(Manifest domain)
        {
            if (domain == null) return null;
            
            // Uses the DataModel's constructor, which also maps children
            return new ManifestDataModel(domain);
        }
        
        // Updates an existing DataModel object from a Domain object.
        public bool UpdateDataModel(ManifestDataModel dataModel, Manifest domain)
        {
            // Update simple properties of the root
            dataModel.Description = domain.Description;
            dataModel.OperationType = domain.OperationType;

            return true;
        }
    }
}