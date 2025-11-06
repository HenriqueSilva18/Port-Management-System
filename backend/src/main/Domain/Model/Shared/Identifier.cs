namespace Domain.Model.Shared;

using System;
using System.Text.RegularExpressions;

/**
 * Value Object que representa um identificador de formato padronizado (ex: LLLNNNNNNN).
 * Garante a imutabilidade e a validação na criação.
 * (e.g., DCK1234512, ARE3982234)
 */
public class Identifier
{
    /**
     * O valor completo da string do Identificador.
     */
    public string Value { get; private set; }

    /**
     * Construtor privado para persistência (EF Core).
     */
    private Identifier() {}

    /**
     * Construtor público que valida e cria o Identificador.
     * @param idValue A string a ser validada (ex: "DCK1234512").
     */
    public Identifier(string idValue)
    {
        if (!IsValid(idValue))
        {
            throw new ArgumentException("Identificador com formato inválido: " + idValue);
        }
        this.Value = idValue;
    }

    /**
     * Valida o formato do identificador (3 Letras Maiúsculas seguidas de 7 dígitos).
     */
    private static bool IsValid(string idValue)
    {
        if (string.IsNullOrWhiteSpace(idValue))
            return false;
            
        // Regex: ^[A-Z]{3} -> 3 letras maiúsculas no início
        //        \d{7}$   -> 7 dígitos no fim
        var match = Regex.Match(idValue, @"^[A-Z]{3}\d{7}$");
        
        return match.Success;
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

        Identifier other = (Identifier)obj;
        return this.Value == other.Value;
    }

    public override int GetHashCode()
    {
        return this.Value.GetHashCode();
    }

    public static bool operator ==(Identifier left, Identifier right)
    {
        if (ReferenceEquals(left, null))
        {
            return ReferenceEquals(right, null);
        }
        return left.Equals(right);
    }

    public static bool operator !=(Identifier left, Identifier right)
    {
        return !(left == right);
    }
}