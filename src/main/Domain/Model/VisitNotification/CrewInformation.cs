using System;
using System.Collections.Generic;
using System.Linq;
using Domain.Model.CargoManifest; // // Import the existing CargoType enum

namespace Domain.Model.VisitNotification
{
    // // Value Object containing information about the vessel's crew.
    public class CrewInformation
    {
        public string CaptainName { get; private set; }
        public int NumCrewMembers { get; private set; }

        // // List of safety officers, required for HAZMAT cargo.
        private readonly List<SafetyOfficer> _safetyOfficers = new List<SafetyOfficer>();
        public IEnumerable<SafetyOfficer> SafetyOfficers => _safetyOfficers.AsReadOnly();

        // // Private constructor for persistence/mapping
        private CrewInformation() { }

        // // Public constructor
        public CrewInformation(string captainName, int numCrewMembers, IEnumerable<SafetyOfficer>? safetyOfficers = null)
        {
            if (string.IsNullOrWhiteSpace(captainName))
                throw new ArgumentException("Captain name cannot be empty.", nameof(captainName));
            if (numCrewMembers < 0)
                throw new ArgumentException("Number of crew members cannot be negative.", nameof(numCrewMembers));

            CaptainName = captainName;
            NumCrewMembers = numCrewMembers;

            if (safetyOfficers != null)
            {
                _safetyOfficers.AddRange(safetyOfficers);
            }
        }

        // // --- Validation Method ---
        // // Checks if safety officers are present when cargo is HAZMAT.
        // // Now uses the correct CargoType enum.
        public bool IsValidForCargoType(CargoType cargoType) // // Changed parameter type
        {
            if (cargoType == CargoType.HAZMAT && !_safetyOfficers.Any()) // // Uses existing enum value
            {
                // // Rule: Safety officers are mandatory if cargo type is Hazmat
                return false;
            }
            return true;
        }


        // // --- Value Object Equality Methods ---
         public override bool Equals(object? obj)
        {
             if (obj == null || GetType() != obj.GetType()) return false;
             CrewInformation other = (CrewInformation)obj;
             return CaptainName == other.CaptainName &&
                    NumCrewMembers == other.NumCrewMembers &&
                    SafetyOfficers.SequenceEqual(other.SafetyOfficers);
        }

        public override int GetHashCode()
        {
             HashCode hash = new HashCode();
             hash.Add(CaptainName);
             hash.Add(NumCrewMembers);
             foreach (var officer in _safetyOfficers)
             {
                 hash.Add(officer);
             }
             return hash.ToHashCode();
        }
    }
}