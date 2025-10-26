using Domain.Model.Shared;
using System;
using System.ComponentModel.DataAnnotations;

namespace Domain.Model.Qualification
{
    public class Qualification : IQualification
    {
        [Key]
        public Identifier Code { get; private set; }
        
        public string Name { get; private set; }

        // EF Core constructor
        private Qualification() { } 

        public Qualification(Identifier code, string name)
        {
            Validate(code, name);
            Code = code;
            Name = name.Trim();
        }

        public bool UpdateName(string name)
        {
            try
            {
                ValidateName(name);
                Name = name.Trim();
                return true;
            }
            catch (ArgumentException)
            {
                return false;
            }
        }
        
        private void Validate(Identifier code, string name)
        {
            
            if (code == null || string.IsNullOrWhiteSpace(code.Value))
                throw new ArgumentException("Code cannot be empty.");

            // AC1: code (≤ 15 chars)
            if (code.Value.Length > 15)
                throw new ArgumentException("Code cannot exceed 15 characters.");
            
            ValidateName(name);
        }

        private void ValidateName(string name)
        {
            if (string.IsNullOrWhiteSpace(name))
                throw new ArgumentException("Name cannot be empty.");

            // AC2: name (2–150 chars)
            if (name.Length < 2 || name.Length > 150)
                throw new ArgumentException("Name must be between 2 and 150 characters.");

            // AC2: name (at least two words)
            if (name.Trim().Split(' ', StringSplitOptions.RemoveEmptyEntries).Length < 2)
                throw new ArgumentException("Name must contain at least two words.");
        }
    }
}