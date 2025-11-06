namespace Domain.Model.Vessel;

using System;
using System.Text.RegularExpressions;

public class IMO
{
    public string Value { get; private set; }
    
    // Construtor privado para persistência
    private IMO() {}
    
    // Construtor público que valida e cria o número IMO
    public IMO(string imoValue)
    {
        if (!IsValid(imoValue))
        {
            throw new ArgumentException("Número IMO inválido: " + imoValue);
        }
        this.Value = imoValue;
    }


    // Valida o formato e o dígito verificador do número IMO.
    private static bool IsValid(string imoValue)
    {
        // 1. Validação de formato básico (ex: "IMO1234567")
        if (string.IsNullOrWhiteSpace(imoValue))
            return false;
            
        // --- CORREÇÃO AQUI ---
        // Regex atualizado: ^IMO -> "IMO" no início
        //                 \\d{7}$ -> 7 dígitos no fim (sem espaço entre eles)
        var match = Regex.Match(imoValue, @"^IMO(\d{7})$"); // Removido o espaço
        
        if (!match.Success)
            return false;

        // 2. Validação do dígito verificador
        string numberPart = match.Groups[1].Value; // Obtém os 7 dígitos
        string firstSixDigits = numberPart.Substring(0, 6);
        
        // Tenta extrair o dígito verificador (o 7º dígito)
        if (!int.TryParse(numberPart.Substring(6), out int checkDigit))
            return false; // Não deveria acontecer se o Regex passou, mas é seguro verificar

        int sum = 0;
        int weight = 7; // O peso começa em 7 para o primeiro dígito
        
        foreach (char c in firstSixDigits)
        {
            // Converte o char '9' para o int 9
            sum += (int)char.GetNumericValue(c) * weight;
            weight--; // peso decrescente (7, 6, 5, 4, 3, 2)
        }

        // 3. Verifica se o último dígito da soma é igual ao dígito verificador
        int calculatedCheckDigit = sum % 10;
        
        return calculatedCheckDigit == checkDigit;
    }
    
    // --- Métodos de Value Object (Igualdade) ---

    /**
     * Converte o objeto para sua representação em string.
     */
    public override string ToString()
    {
        return this.Value;
    }

    /**
     * Verifica se este objeto é igual a outro.
     */
    public override bool Equals(object? obj)
    {
        if (obj == null || GetType() != obj.GetType())
        {
            return false;
        }

        IMO other = (IMO)obj;
        return this.Value == other.Value;
    }

    /**
     * Gera um hash code baseado no valor.
     */
    public override int GetHashCode()
    {
        return this.Value.GetHashCode();
    }

    /**
     * Sobrecarga do operador de igualdade.
     */
    public static bool operator ==(IMO? left, IMO? right)
    {
        if (ReferenceEquals(left, null))
        {
            return ReferenceEquals(right, null);
        }
        return left.Equals(right);
    }

    /**
     * Sobrecarga do operador de desigualdade.
     */
    public static bool operator !=(IMO? left, IMO? right)
    {
        return !(left == right);
    }
}