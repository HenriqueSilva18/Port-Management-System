using Domain.Model.Vessel;

namespace Application.DTO.Vessel
{
    public class VesselDTO
    {
        public string Imo { get; set; } // O ID (IMO) como string
        public string Name { get; set; }
        public double Length { get; set; }
        public double Width { get; set; }
        public string VesselTypeName { get; set; } // A FK

        public VesselDTO() { }

        public VesselDTO(string imo, string name, double length, double width, string vesselTypeName)
        {
            Imo = imo;
            Name = name;
            Length = length;
            Width = width;
            VesselTypeName = vesselTypeName;
        }

        // --- Mapeamento Estático (como no ColaboratorDTO) ---

        public static VesselDTO ToDTO(Domain.Model.Vessel.Vessel domain)
        {
            if (domain == null) return null;
            return new VesselDTO(
                domain.Id.Value, // Converte IMO para string
                domain.Name,
                domain.Length,
                domain.Width,
                domain.VesselTypeName
            );
        }

        public static IEnumerable<VesselDTO> ToDTO(IEnumerable<Domain.Model.Vessel.Vessel> domains)
        {
            var dtos = new List<VesselDTO>();
            foreach (var d in domains)
            {
                dtos.Add(ToDTO(d));
            }
            return dtos;
        }

        public static Domain.Model.Vessel.Vessel ToDomain(VesselDTO dto)
        {
            if (dto == null) return null;

            // 1. O DTO é responsável por criar o Objeto de Valor
            IMO imo = new IMO(dto.Imo);

            // 2. O DTO chama o construtor diretamente
            return new Domain.Model.Vessel.Vessel(
                imo,
                dto.Name,
                dto.Length,
                dto.Width,
                dto.VesselTypeName
            );
        }
    }
}