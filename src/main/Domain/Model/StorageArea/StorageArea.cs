using System;

namespace Domain.Model.StorageArea
{
    public class StorageArea : IStorageArea
    {
        public long Id { get; private set; }
        public string Name { get; set; }
        public string Location { get; set; }

        public StorageArea(string name, string location)
        {
            if (string.IsNullOrWhiteSpace(name))
            {
                throw new ArgumentException("Storage area name cannot be null or whitespace.", nameof(name));
            }

            Name = name;
            Location = location;
        }
        
        private StorageArea() { }
    }
}