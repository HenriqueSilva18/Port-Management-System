using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using Domain.Model.Vessel; // Para o construtor

namespace DataModel.Model.Vessel
{
    public class VesselDataModel
    {
        [Key] // Chave Primária
        [StringLength(10)] // "IMO1234567"
        public string Id { get; set; } // O IMO como string

        public string Name { get; set; }
        public double Length { get; set; }
        public double Width { get; set; }

        // Chave Estrangeira
        public string VesselTypeName { get; set; }

        // Propriedade de navegação
        [ForeignKey("VesselTypeName")]
        public virtual VesselTypeDataModel VesselType { get; set; }

        // Construtor vazio para o EF Core
        public VesselDataModel() {}

        // Construtor que converte do Domínio
        public VesselDataModel(Domain.Model.Vessel.Vessel domain)
        {
            Id = domain.Id.Value; // Converte de Objeto de Valor IMO para string
            Name = domain.Name;
            Length = domain.Length;
            Width = domain.Width;
            VesselTypeName = domain.VesselTypeName;
        }
    }
}