using Domain.Model.Shared;
using System;

namespace Domain.Model.CargoManifest
{
    // Represents a single entry (a container) within a Cargo Manifest.
    public class ManifestEntry
    {

        // Primary Key (e.g., MFE1234567).
        public Identifier Id { get; private set; }
        
        /// Foreign Key to the parent Manifest.
        public Identifier ManifestId { get; private set; }

        public string Description { get; private set; }
        public ContainerISO ContainerISO { get; private set; }
        public CargoType CargoType { get; private set; }
        public Position Position { get; private set; }
        
        // Private constructor for persistence.
        private ManifestEntry() {}
        
        // Public constructor for creating a new Manifest Entry.
        public ManifestEntry(
            Identifier id, 
            Identifier manifestId, 
            string description, 
            ContainerISO containerISO, 
            CargoType cargoType, 
            Position position)
        {
            // Validation for nulls (objects and identifiers)
            if (id == null) throw new ArgumentNullException(nameof(id));
            
            // Specific validation for the prefix
            if (!id.Value.StartsWith("MFE"))
            {
                throw new ArgumentException("ManifestEntry Id must start with 'MFE'.", nameof(id));
            }

            if (manifestId == null) throw new ArgumentNullException(nameof(manifestId));
            if (containerISO == null) throw new ArgumentNullException(nameof(containerISO));
            if (position == null) throw new ArgumentNullException(nameof(position));

            // Validation for simple types
            if (string.IsNullOrWhiteSpace(description)) 
                throw new ArgumentException("Description cannot be empty.", nameof(description));

            this.Id = id;
            this.ManifestId = manifestId;
            this.Description = description;
            this.ContainerISO = containerISO;
            this.CargoType = cargoType;
            this.Position = position;
        }
    }
}