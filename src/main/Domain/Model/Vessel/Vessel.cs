using System;

namespace Domain.Model.Vessel
{
    // Esta é a Raiz do Agregado (Aggregate Root) para Vessel
    public class Vessel : IVessel, IAggregateRoot
    {
        // O ID é agora o nosso Objeto de Valor 'IMO'
        public IMO Id { get; private set; }

        public string Name { get; private set; }
        public double Length { get; private set; }
        public double Width { get; private set; }

        // --- Relação entre Agregados ---
        // Guardamos o ID do outro agregado, que agora é uma string (o Name do VesselType)
        public string VesselTypeName { get; private set; }

        // Construtor privado para o EF Core
        private Vessel() { }

        // Construtor público
        public Vessel(IMO id, string name, double length, double width, string vesselTypeName)
        {
            // Validações
            if (string.IsNullOrWhiteSpace(name))
                throw new ArgumentException("Nome é obrigatório", nameof(name));
            if (length <= 0)
                throw new ArgumentException("Comprimento deve ser positivo", nameof(length));
            if (width <= 0)
                throw new ArgumentException("Largura deve ser positiva", nameof(width));
            if (string.IsNullOrWhiteSpace(vesselTypeName))
                throw new ArgumentException("O nome do tipo de navio é obrigatório", nameof(vesselTypeName));


            Id = id; // O ID (IMO) é recebido no construtor
            Name = name;
            Length = length;
            Width = width;
            VesselTypeName = vesselTypeName;
        }

        // Métodos de negócio (exemplo)
        public void UpdateDimensions(double newLength, double newWidth)
        {
            if (newLength <= 0)
                throw new ArgumentException("Comprimento deve ser positivo", nameof(newLength));
            if (newWidth <= 0)
                throw new ArgumentException("Largura deve ser positiva", nameof(newWidth));

            Length = newLength;
            Width = newWidth;
        }
    }
}