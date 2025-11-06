namespace Domain.Model.Shared;

using System;

public class Nationality
{
	public string Value { get; private set; }
	private Nationality() { }
	public Nationality(string value)
	{
		if (!IsValid(value))
		{
			throw new ArgumentException("Nationality invalid.", nameof(value));
		}
		Value = value;
	}
	private static bool IsValid(string value) => !string.IsNullOrWhiteSpace(value) && value.Length <= 50;
	public override string ToString() => Value;
	public override bool Equals(object? obj) => obj is Nationality other && this.Value == other.Value;
	public override int GetHashCode() => Value.GetHashCode();
	public static bool operator ==(Nationality left, Nationality right) => Equals(left, right);
	public static bool operator !=(Nationality left, Nationality right) => !Equals(left, right);
}
