namespace Domain.Model.Shared;

using System;
using System.Text.RegularExpressions;

public class Phone
{
	public string Value { get; private set; }
	private Phone() { }
	public Phone(string value)
	{
		if (!IsValid(value))
		{
			throw new ArgumentException("Invalid phone number format.", nameof(value));
		}
		Value = value;
	}
	private static bool IsValid(string value)
	{
		if (string.IsNullOrWhiteSpace(value)) return false;
		return Regex.IsMatch(value, @"^\+?[\d\s\-\(\)]+$") && value.Length <= 20;
	}
	public override string ToString() => Value;
	public override bool Equals(object? obj) => obj is Phone other && this.Value == other.Value;
	public override int GetHashCode() => Value.GetHashCode();
	public static bool operator ==(Phone left, Phone right) => Equals(left, right);
	public static bool operator !=(Phone left, Phone right) => !Equals(left, right);
}
