namespace Domain.Model.ComplementaryTaskCategory;

using System;
using System.Text.RegularExpressions;

/// <summary>
/// Value Object que representa um código de categoria de tarefa (ex: CTC001).
/// Formato: 3 letras maiúsculas seguidas de 3 dígitos.
/// </summary>
public class TaskCategoryCode
{
    public string Value { get; private set; }

    private TaskCategoryCode() { }

    public TaskCategoryCode(string codeValue)
    {
        if (!IsValid(codeValue))
        {
            throw new ArgumentException("Invalid task category code format: " + codeValue);
        }
        this.Value = codeValue;
    }

    /// <summary>
    /// Validates the code format (3 uppercase letters followed by 3 digits).
    /// </summary>
    private static bool IsValid(string codeValue)
    {
        if (string.IsNullOrWhiteSpace(codeValue))
            return false;

        // Regex: ^[A-Z]{3}\d{3}$ -> 3 uppercase letters + 3 digits
        var match = Regex.Match(codeValue, @"^[A-Z]{3}\d{3}$");
        return match.Success;
    }

    public override string ToString() => this.Value;

    public override bool Equals(object? obj)
    {
        if (obj == null || GetType() != obj.GetType())
            return false;

        TaskCategoryCode other = (TaskCategoryCode)obj;
        return this.Value == other.Value;
    }

    public override int GetHashCode() => this.Value.GetHashCode();

    public static bool operator ==(TaskCategoryCode left, TaskCategoryCode right)
    {
        if (ReferenceEquals(left, null))
            return ReferenceEquals(right, null);
        return left.Equals(right);
    }

    public static bool operator !=(TaskCategoryCode left, TaskCategoryCode right) => !(left == right);
}
