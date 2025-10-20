using Domain.Model.Shared;
using System;
using System.Collections.Generic;
using System.Linq;

namespace Domain.Model.CargoManifest
{
    // Aggregate Root for the Cargo Manifest.
    public class Manifest
    {
        // Primary Key (e.g., CMF1234567).
        public Identifier Id { get; private set; }
        
        // Foreign Key to the related Vessel Visit Notification.
        public Identifier NotificationId { get; private set; }

        public string Description { get; private set; }
        public OperationType OperationType { get; private set; }

        // --- Child Entities Collection ---
        
        // Private list to hold the child entities
        private readonly List<ManifestEntry> _manifestEntries = new List<ManifestEntry>();
        
        // Read-only public accessor for the manifest entries.
        public IEnumerable<ManifestEntry> ManifestEntries => _manifestEntries.AsReadOnly();
        
        // Private constructor for persistence.
        private Manifest() {}
        
        // Public constructor for creating a new Manifest.
        public Manifest(
            Identifier id, 
            Identifier notificationId, 
            string description, 
            OperationType operationType)
        {
            if (id == null) throw new ArgumentNullException(nameof(id));
            
            // Specific validation for the prefix
            if (!id.Value.StartsWith("CMF"))
            {
                throw new ArgumentException("Manifest Id must start with 'CMF'.", nameof(id));
            }

            if (notificationId == null) throw new ArgumentNullException(nameof(notificationId));
            
            this.Id = id;
            this.NotificationId = notificationId;
            this.Description = description ?? string.Empty;
            this.OperationType = operationType;
        }
        
        // --- Aggregate Behavior ---

        // Adds a new entry to the manifest, enforcing business rules.
        public void AddManifestEntry(ManifestEntry entry)
        {
            if (entry == null) 
                throw new ArgumentNullException(nameof(entry));
            
            // Rule: Ensure the entry belongs to *this* manifest
            if (entry.ManifestId != this.Id)
            {
                throw new InvalidOperationException("Cannot add an entry that belongs to a different manifest.");
            }
            
            // Rule: Check for duplicates (e.g., same position or container)
            if (_manifestEntries.Any(e => e.Position == entry.Position))
            {
                throw new InvalidOperationException($"Position {entry.Position.ToString()} is already occupied in this manifest.");
            }
            
            if (_manifestEntries.Any(e => e.ContainerISO == entry.ContainerISO))
            {
                throw new InvalidOperationException($"Container {entry.ContainerISO.Value} is already listed in this manifest.");
            }

            _manifestEntries.Add(entry);
        }
        
        // Removes an entry from the manifest using its ID.
        public bool RemoveManifestEntry(Identifier entryId)
        {
            if (entryId == null) return false;
            
            var entry = _manifestEntries.FirstOrDefault(e => e.Id == entryId);
            if (entry != null)
            {
                return _manifestEntries.Remove(entry);
            }
            return false;
        }
        
        // --- Methods to update root properties ---
        
        // Updates the manifest's description.
        public void UpdateDescription(string newDescription)
        {
            this.Description = newDescription ?? string.Empty;
        }
        
        // Updates the manifest's operation type.
        public void ChangeOperationType(OperationType newType)
        {
            // Rule: Cannot change type if entries exist.
            if (_manifestEntries.Any())
            {
                throw new InvalidOperationException("Cannot change operation type when manifest entries exist.");
            }
            this.OperationType = newType;
        }
    }
}