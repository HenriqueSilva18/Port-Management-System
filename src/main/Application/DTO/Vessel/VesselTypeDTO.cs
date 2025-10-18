using Domain.Model.Vessel;

namespace Application.DTO.Vessel
{
    public class VesselTypeDTO
    {
        public string Name { get; set; }
        public string Description { get; set; }
        
        public VesselTypeDTO() { }

        public VesselTypeDTO(string name, string description)
        {
            Name = name;
            Description = description;
        }

        // --- Mapeamento Estático (como no ColaboratorDTO) ---

        public static VesselTypeDTO ToDTO(VesselType domain)
        {
            if (domain == null) return null;
            return new VesselTypeDTO(domain.Name, domain.Description);
        }

        public static IEnumerable<VesselTypeDTO> ToDTO(IEnumerable<VesselType> domains)
        {
            var dtos = new List<VesselTypeDTO>();
            foreach (var d in domains)
            {
                dtos.Add(ToDTO(d));
            }
            return dtos;
        }

        public static VesselType ToDomain(VesselTypeDTO dto)
        {
            if (dto == null) return null;
            // O DTO chama o construtor diretamente (tal como no ColaboratorDTO)
            return new VesselType(dto.Name, dto.Description);
        }
    }
}