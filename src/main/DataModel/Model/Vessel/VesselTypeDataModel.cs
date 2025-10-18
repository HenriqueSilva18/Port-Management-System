using System.ComponentModel.DataAnnotations;
using Domain.Model.Vessel; // Para o construtor

namespace DataModel.Model.Vessel
{
    public class VesselTypeDataModel
    {
        [Key] // Chave Primária
        [StringLength(100)] // Definir um tamanho
        public string Name { get; set; }

        public string Description { get; set; }

        // Propriedade de navegação
        public virtual ICollection<VesselDataModel> Vessels { get; set; }

        // Construtor vazio para o EF Core
        public VesselTypeDataModel() {}

        // Construtor que converte do Domínio (como no ColaboratorDataModel)
        public VesselTypeDataModel(VesselType domain)
        {
            Name = domain.Name;
            Description = domain.Description;
        }
    }
}