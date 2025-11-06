namespace Domain.Model.Shared;

using System;
using System.Text.RegularExpressions;

public class TaxNumber
{
	public string Value { get; private set; }
	private TaxNumber() { }
	public TaxNumber(string value)
	{
		if (!IsValid(value))
		{
			throw new ArgumentException("Tax Number is invalid.", nameof(value));
		}
		Value = value;
	}
	private static bool IsValid(string value)
	{
		if (string.IsNullOrWhiteSpace(value) || value.Length > 50) return false;
		// TODO: Add specific format validation if needed
		return true;
	}
	public override string ToString() => Value;
	public override bool Equals(object? obj) => obj is TaxNumber other && this.Value == other.Value;
	public override int GetHashCode() => Value.GetHashCode();
	public static bool operator ==(TaxNumber left, TaxNumber right) => Equals(left, right);
	public static bool operator !=(TaxNumber left, TaxNumber right) => !Equals(left, right);
}
