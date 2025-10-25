namespace Domain.Model.Shared;

using System;

public class Address
{
	public string Street { get; private set; }
	public string City { get; private set; }
	public string PostalCode { get; private set; }
	public string Country { get; private set; }
	private Address() { }
	public Address(string street, string city, string postalCode, string country)
	{
		if (!IsValid(street, city, postalCode, country))
		{
			throw new ArgumentException("Invalid address components.");
		}
		Street = street;
		City = city;
		PostalCode = postalCode;
		Country = country;
	}
	private static bool IsValid(string street, string city, string postalCode, string country)
	{
		if (string.IsNullOrWhiteSpace(street) || street.Length > 100) return false;
		if (string.IsNullOrWhiteSpace(city)  || city.Length > 50) return false;
		if (string.IsNullOrWhiteSpace(postalCode) || postalCode.Length > 20) return false;
		if (string.IsNullOrWhiteSpace(country)  || country.Length > 50) return false;
		return true;
	}
	public override bool Equals(object? obj) => obj is Address other && Street == other.Street && City == other.City && PostalCode == other.PostalCode && Country == other.Country;
	public override int GetHashCode() => HashCode.Combine(Street, City, PostalCode, Country);
	public override string ToString() => $"{Street}, {City}, {PostalCode}, {Country}";
}

