using Domain.Model.StorageArea;

namespace Application.DTO
{
    public class StorageAreaDTO
    {
        public long Id { get; set; }
        public string Name { get; set; }
        public string Location { get; set; }

        public static StorageAreaDTO ToDTO(IStorageArea storageArea)
        {
            return new StorageAreaDTO
            {
                Id = storageArea.Id,
                Name = storageArea.Name,
                Location = storageArea.Location
            };
        }

        public static IEnumerable<StorageAreaDTO> ToDTO(IEnumerable<IStorageArea> storageAreas)
        {
            return storageAreas.Select(ToDTO);
        }
    }
}