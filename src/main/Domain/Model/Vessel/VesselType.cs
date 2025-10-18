using System;

namespace Domain.Model.Vessel
{
    // Esta continua a ser uma Raiz de Agregado (Aggregate Root)
    public class VesselType : IVesselType, IAggregateRoot
    {
        // O 'Name' é agora o Identificador (ID) desta entidade.
        // O 'set' é 'private' para proteger a identidade.
        public string Name { get; private set; }

        public string Description { get; private set; }

        // Construtor privado para o EF Core
        private VesselType() { }

        // Construtor público para criar um novo tipo
        public VesselType(string name, string description)
        {
            if (string.IsNullOrWhiteSpace(name))
            {
                throw new ArgumentException("O nome (ID) do tipo de navio não pode ser vazio.", nameof(name));
            }

            Name = name;
            Description = description ?? string.Empty;
        }

        // Método para alterar o estado
        public void UpdateDescription(string newDescription)
        {
            Description = newDescription ?? string.Empty;
        }
    }
}