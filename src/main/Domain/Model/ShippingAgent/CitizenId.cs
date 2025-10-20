namespace Domain.Model.Shared;

using System;

/**

Value Object for Citizen ID number.*/
public class CitizenId
{
    public string Value { get; private set; }

    private CitizenId() {} // For EF Core

    public CitizenId(string value)
    {
        if (!IsValid(value))
        {
            throw new ArgumentException("Citizen ID cannot be empty and must be max 30 characters.", nameof(value));
        }
        Value = value;
    }

    private static bool IsValid(string value)
    {
        // Basic validation. Add specific format checks if needed.
        return !string.IsNullOrWhiteSpace(value) && value.Length <= 30;
    }

    // --- Value Object Equality ---
    public override string ToString() => Value;
    public override bool Equals(object? obj) => obj is CitizenId other && this.Value == other.Value;
    public override int GetHashCode() => Value.GetHashCode();
    public static bool operator ==(CitizenId left, CitizenId right) => Equals(left, right);
    public static bool operator !=(CitizenId left, CitizenId right) => !Equals(left, right);
}
