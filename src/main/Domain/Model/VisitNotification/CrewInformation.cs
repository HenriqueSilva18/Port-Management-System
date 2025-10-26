// src/main/Domain/Model/VisitNotification/CrewInformation.cs
using System;
using System.Collections.Generic;
using System.Linq;
using Domain.Model.CargoManifest; // Import the CargoType enum

namespace Domain.Model.VisitNotification
{
    // Value Object containing information about the vessel's crew.
    public class CrewInformation
    {
        public string CaptainName { get; private set; }
        public int NumCrewMembers { get; private set; }

        // List of safety officers, required for HAZMAT cargo.
        private readonly List<SafetyOfficer> _safetyOfficers = new List<SafetyOfficer>();
        public IEnumerable<SafetyOfficer> SafetyOfficers => _safetyOfficers.AsReadOnly();

        // Private constructor for persistence/mapping.
        private CrewInformation() { }

        // Public constructor for creation.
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

        // --- Validation Method ---
        
        // This is the crucial domain rule check.
        // Checks if safety officers are present when cargo is HAZMAT.
        public bool IsValidForCargoType(CargoType cargoType)
        {
            // Rule: Safety officers are mandatory ONLY if cargo type is Hazmat.
            if (cargoType == CargoType.HAZMAT && !_safetyOfficers.Any())
            {
                return false;
            }
            return true;
        }


        // --- Value Object Equality Methods ---
        
         public override bool Equals(object? obj)
        {
             if (obj == null || GetType() != obj.GetType()) return false;
             CrewInformation other = (CrewInformation)obj;
             
             // SequenceEqual checks if the lists contain the same officers.
             // Since SafetyOfficer.Equals() now checks by ID, this checks
             // if the same officers are present in the same order.
             return CaptainName == other.CaptainName &&
                    NumCrewMembers == other.NumCrewMembers &&
                    SafetyOfficers.SequenceEqual(other.SafetyOfficers);
        }

        public override int GetHashCode()
        {
             HashCode hash = new HashCode();
             hash.Add(CaptainName);
             hash.Add(NumCrewMembers);
             // Add each officer to the hash code.
             foreach (var officer in _safetyOfficers)
             {
                 hash.Add(officer); // This will use SafetyOfficer.GetHashCode()
             }
             return hash.ToHashCode();
        }
    }
}