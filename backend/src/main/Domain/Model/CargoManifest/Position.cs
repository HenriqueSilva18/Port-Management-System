using System;

namespace Domain.Model.CargoManifest
{
    // Value Object representing a container's position in the vessel (Bay, Row, Tier).
    public class Position
    {
        public int Bay { get; private set; }
        public int Row { get; private set; }
        public int Tier { get; private set; }
        
        // Private constructor for persistence.
        private Position() {}
        
        // Creates a new Position instance, validating the coordinates.
        public Position(int bay, int row, int tier)
        {
            // Validation: ensuring positions are positive.
            if (bay <= 0) throw new ArgumentException("Bay must be a positive number.", nameof(bay));
            if (row <= 0) throw new ArgumentException("Row must be a positive number.", nameof(row));
            if (tier <= 0) throw new ArgumentException("Tier must be a positive number.", nameof(tier));
            
            this.Bay = bay;
            this.Row = row;
            this.Tier = tier;
        }
        
        // --- Value Object Equality Methods ---

        public override bool Equals(object? obj)
        {
            if (obj == null || GetType() != obj.GetType()) return false;
            Position other = (Position)obj;
            return this.Bay == other.Bay && 
                   this.Row == other.Row && 
                   this.Tier == other.Tier;
        }

        public override int GetHashCode() => HashCode.Combine(Bay, Row, Tier);

        public static bool operator ==(Position left, Position right)
        {
            if (ReferenceEquals(left, null)) return ReferenceEquals(right, null);
            return left.Equals(right);
        }
        
        public static bool operator !=(Position left, Position right) => !(left == right);

        public override string ToString() => $"Bay: {Bay}, Row: {Row}, Tier: {Tier}";
    }
}