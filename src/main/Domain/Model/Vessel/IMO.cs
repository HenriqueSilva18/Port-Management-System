using System;
using System.Text.RegularExpressions;

namespace Domain.Model.Vessel
{
    // Usamos 'readonly record struct' para um Objeto de Valor (Value Object)
    // que é leve e imutável.
    public readonly partial record struct IMO
    {
        public string Value { get; }

        public IMO(string value)
        {
            if (!IsValid(value))
            {
                throw new ArgumentException("Formato de número IMO inválido. Deve ser 'IMO' seguido de 7 dígitos (ex: IMO1234567).", nameof(value));
            }
            Value = value;
        }

        // Validação simples de exemplo. Pode ser melhorada.
        // (ex: "IMO" + 7 dígitos numéricos)
        private static bool IsValid(string imoValue)
        {
            if (string.IsNullOrWhiteSpace(imoValue))
                return false;
            
            // Exemplo de regra: "IMO" + 7 dígitos.
            // A regex \d{7} significa "exatamente 7 dígitos".
            return IMORegex().IsMatch(imoValue);
        }

        // Para performance, a Regex é compilada
        [GeneratedRegex("^IMO\\d{7}$", RegexOptions.Compiled)]
        private static partial Regex IMORegex();

        // Permite conversões fáceis
        public override string ToString() => Value;
        public static implicit operator string(IMO id) => id.Value;

        // Permite a comparação de 'IMO' com 'string' (ex: vessel.Id == "IMO1234567")
        public static bool operator ==(IMO left, string right) => left.Value == right;
        public static bool operator !=(IMO left, string right) => left.Value != right;
    }
}