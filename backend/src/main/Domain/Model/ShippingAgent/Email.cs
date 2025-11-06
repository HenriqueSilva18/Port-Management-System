namespace Domain.Model.Shared;

using System;
using System.Net.Mail;
using System.Text.RegularExpressions;

public class Email
{
	public string Value { get; private set; }
	private Email() { }
	public Email(string value)
	{
		if (!IsValid(value))
		{
			throw new ArgumentException("Invalid email address format.", nameof(value));
		}
		Value = value;
	}
	private static bool IsValid(string email)
	{
		if (string.IsNullOrWhiteSpace(email)) return false;
		
		string pattern = @"^[^@\s]+@[^@\s]+\.[^@\s]{2,}$";
		return Regex.IsMatch(email, pattern, RegexOptions.IgnoreCase);
	}
	public override string ToString() => Value;
	public override bool Equals(object? obj) => obj is Email other && this.Value == other.Value;
	public override int GetHashCode() => Value.GetHashCode();
	public static bool operator ==(Email left, Email right) => Equals(left, right);
	public static bool operator !=(Email left, Email right) => !Equals(left, right);
}

