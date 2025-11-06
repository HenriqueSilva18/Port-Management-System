
using System;
using Domain.Model.Shared;

namespace Domain.Model.VisitNotification
{
    // Value Object representing a Safety Officer, part of Crew Information.
    // Required if cargo type is HAZMAT.
    public class SafetyOfficer
    {
        // Unique Identifier for the Safety Officer
        public CitizenId Id { get; private set; }
        public string Name { get; private set; }
        public string Nationality { get; private set; }

        // Private constructor for persistence/mapping (e.g., EF Core).
        private SafetyOfficer() { }

        // Public constructor for creation.
        public SafetyOfficer(CitizenId id, string name, string nationality)
        {
            // Validation rules.
            if (id == null) 
                throw new ArgumentNullException(nameof(id));
            
            if (string.IsNullOrWhiteSpace(name))
                throw new ArgumentException("Safety Officer name cannot be empty.", nameof(name));
            if (string.IsNullOrWhiteSpace(nationality))
                throw new ArgumentException("Safety Officer nationality cannot be empty.", nameof(nationality));

            Id = id;
            Name = name;
            Nationality = nationality;
        }

        // --- Value Object Equality Methods ---
        
        public override bool Equals(object? obj)
        {
            if (obj == null || GetType() != obj.GetType()) return false;
            SafetyOfficer other = (SafetyOfficer)obj;
            
            return Id == other.Id;
        }

        // HashCode should be based on the property used for Equals.
        public override int GetHashCode() => Id.GetHashCode();
    }
}