// src/main/Domain/Model/VisitNotification/SafetyOfficer.cs
using System;
using Domain.Model.Shared; // Required for Identifier

namespace Domain.Model.VisitNotification
{
    // Value Object representing a Safety Officer, part of Crew Information.
    // Required if cargo type is HAZMAT.
    public class SafetyOfficer
    {
        // Unique Identifier for the Safety Officer (e.g., SAF0000001)
        public Identifier Id { get; private set; }
        public string Name { get; private set; }
        public string Nationality { get; private set; }

        // Private constructor for persistence/mapping (e.g., EF Core).
        private SafetyOfficer() { }

        // Public constructor for creation.
        public SafetyOfficer(Identifier id, string name, string nationality)
        {
            // Validation rules.
            if (id == null) 
                throw new ArgumentNullException(nameof(id));
            
            // Enforce the ID prefix for this specific VO.
            if (!id.Value.StartsWith("SAF")) // SAF for Safety OFficer
            {
                throw new ArgumentException("SafetyOfficer Id must start with 'SAF'.", nameof(id));
            }
            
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
            
            // Two SafetyOfficers are the same if their IDs are the same.
            // Name and Nationality are attributes of that ID.
            return Id == other.Id;
        }

        // HashCode should be based on the property used for Equals.
        public override int GetHashCode() => Id.GetHashCode();
    }
}