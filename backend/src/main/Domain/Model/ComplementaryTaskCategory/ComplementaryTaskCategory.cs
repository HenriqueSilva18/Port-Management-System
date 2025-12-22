using System;
using System.ComponentModel.DataAnnotations;

namespace Domain.Model.ComplementaryTaskCategory
{
    public class ComplementaryTaskCategory : IComplementaryTaskCategory
    {
        [Key]
        public TaskCategoryCode Code { get; private set; }
        
        public string Name { get; private set; }
        
        public string Description { get; private set; }
        
        public int? DefaultDurationMinutes { get; private set; }

        // EF Core constructor
        private ComplementaryTaskCategory() { }

        public ComplementaryTaskCategory(TaskCategoryCode code, string name, string description, int? defaultDurationMinutes = null)
        {
            Validate(code, name, description, defaultDurationMinutes);
            Code = code;
            Name = name.Trim();
            Description = description?.Trim() ?? string.Empty;
            DefaultDurationMinutes = defaultDurationMinutes;
        }

        public bool Update(string name, string description, int? defaultDurationMinutes)
        {
            try
            {
                ValidateName(name);
                ValidateDescription(description);
                ValidateDuration(defaultDurationMinutes);
                
                Name = name.Trim();
                Description = description?.Trim() ?? string.Empty;
                DefaultDurationMinutes = defaultDurationMinutes;
                return true;
            }
            catch (ArgumentException)
            {
                return false;
            }
        }

        private void Validate(TaskCategoryCode code, string name, string description, int? defaultDurationMinutes)
        {
            if (code == null || string.IsNullOrWhiteSpace(code.Value))
                throw new ArgumentException("Code cannot be empty.");

            ValidateName(name);
            ValidateDescription(description);
            ValidateDuration(defaultDurationMinutes);
        }

        private void ValidateName(string name)
        {
            if (string.IsNullOrWhiteSpace(name))
                throw new ArgumentException("Name cannot be empty.");

            if (name.Length < 2 || name.Length > 100)
                throw new ArgumentException("Name must be between 2 and 100 characters.");
        }

        private void ValidateDescription(string description)
        {
            if (description != null && description.Length > 500)
                throw new ArgumentException("Description cannot exceed 500 characters.");
        }

        private void ValidateDuration(int? defaultDurationMinutes)
        {
            if (defaultDurationMinutes.HasValue && defaultDurationMinutes.Value <= 0)
                throw new ArgumentException("Default duration must be a positive number.");
        }
    }
}
