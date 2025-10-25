using System;

namespace Domain.Model.VisitNotification
{
    // Value Object representing a Safety Officer, part of Crew Information.
    // Required if cargo type is HAZMAT.
    public class SafetyOfficer
    {
        public string Name { get; private set; }
        public string CertificationNumber { get; private set; }

        // Private constructor for persistence/mapping
        private SafetyOfficer() { }

        public SafetyOfficer(string name, string certificationNumber)
        {
            if (string.IsNullOrWhiteSpace(name))
                throw new ArgumentException("Safety Officer name cannot be empty.", nameof(name));
            if (string.IsNullOrWhiteSpace(certificationNumber))
                throw new ArgumentException("Safety Officer certification number cannot be empty.", nameof(certificationNumber));

            Name = name;
            CertificationNumber = certificationNumber;
        }

        // --- Value Object Equality Methods ---
        public override bool Equals(object? obj)
        {
            if (obj == null || GetType() != obj.GetType()) return false;
            SafetyOfficer other = (SafetyOfficer)obj;
            return Name == other.Name && CertificationNumber == other.CertificationNumber;
        }

        public override int GetHashCode() => HashCode.Combine(Name, CertificationNumber);
    }
}