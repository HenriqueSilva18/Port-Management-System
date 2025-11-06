using System;
using System.Text.RegularExpressions;

namespace Domain.Model.CargoManifest
{
    // Value Object representing a container's ISO 6346 code.
    // Ensures format validation (e.g., 4 letters, 7 digits) upon creation.
    public class ContainerISO
    {
        public string Value { get; private set; }
        
        // Private constructor for persistence.
        private ContainerISO() {}
        
        // Creates a new ContainerISO instance, validating the format.
        public ContainerISO(string isoValue)
        {
            if (!IsValid(isoValue))
            {
                throw new ArgumentException("Invalid Container ISO format: " + isoValue, nameof(isoValue));
            }
            this.Value = isoValue;
        }
        
        // Validates the ISO 6346 format (4 capital letters followed by 7 digits).
        private static bool IsValid(string isoValue)
        {
            if (string.IsNullOrWhiteSpace(isoValue))
                return false;
            
            // Regex: ^[A-Z]{4} -> 4 capital letters
            //        \d{7}$   -> 7 digits
            return Regex.IsMatch(isoValue, @"^[A-Z]{4}\d{7}$");
        }

        // --- Value Object Equality Methods ---

        public override string ToString() => this.Value;

        public override bool Equals(object? obj)
        {
            if (obj == null || GetType() != obj.GetType()) return false;
            ContainerISO other = (ContainerISO)obj;
            return this.Value == other.Value;
        }

        public override int GetHashCode() => this.Value.GetHashCode();

        public static bool operator ==(ContainerISO left, ContainerISO right)
        {
            if (ReferenceEquals(left, null)) return ReferenceEquals(right, null);
            return left.Equals(right);
        }

        public static bool operator !=(ContainerISO left, ContainerISO right) => !(left == right);
    }
}