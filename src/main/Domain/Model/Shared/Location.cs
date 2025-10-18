namespace Domain.Model.Shared;

using System;

/**
 * Value Object que representa uma Localização.
 * Garante a imutabilidade e a validação na criação.
 */
public class Location
{
    /**
     * O valor da string da Localização.
     */
    public string Value { get; private set; }
    
    /**
     * Construtor privado para persistência (EF Core).
     */
    private Location() {}

    /**
     * Construtor público que valida e cria a Localização.
     */
    public Location(string locationValue)
    {
        if (!IsValid(locationValue))
        {
            throw new ArgumentException("Valor de localização inválido. Não pode ser nulo ou vazio e deve ter no máx. 255 caracteres.");
        }
        this.Value = locationValue;
    }

    /**
     * Validação simples para a localização.
     */
    private static bool IsValid(string locationValue)
    {
        if (string.IsNullOrWhiteSpace(locationValue))
            return false;
            
        if (locationValue.Length > 255) // Limite de tamanho (arbitrário, mas útil)
            return false;

        return true;
    }
    
    // --- Métodos de Value Object (Igualdade) ---

    public override string ToString()
    {
        return this.Value;
    }

    public override bool Equals(object? obj)
    {
        if (obj == null || GetType() != obj.GetType())
        {
            return false;
        }

        Location other = (Location)obj;
        return this.Value == other.Value;
    }

    public override int GetHashCode()
    {
        return this.Value.GetHashCode();
    }

    public static bool operator ==(Location left, Location right)
    {
        if (ReferenceEquals(left, null))
        {
            return ReferenceEquals(right, null);
        }
        return left.Equals(right);
    }

    public static bool operator !=(Location left, Location right)
    {
        return !(left == right);
    }
}