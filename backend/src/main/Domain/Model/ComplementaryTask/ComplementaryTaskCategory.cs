using System;

namespace Domain.Model.ComplementaryTask
{
    public class ComplementaryTaskCategory
    {
        public Guid Id { get; private set; }
        public string Name { get; private set; }

        private ComplementaryTaskCategory()
        {
            // Only for EF Core
        }

        public ComplementaryTaskCategory(string name)
        {
            if (string.IsNullOrWhiteSpace(name))
                throw new ArgumentException("Category name cannot be empty.");

            Id = Guid.NewGuid();
            Name = name;
        }
    }
}
