namespace Domain.Model.Vessel
{
    /// <summary>
    /// Define o contrato público para um Navio (Vessel).
    /// </summary>
    public interface IVessel
    {
        /// <summary>
        /// O identificador único (Chave Primária) do navio,
        /// representado pelo seu número IMO.
        /// </summary>
        IMO Id { get; }

        /// <summary>
        /// O nome comum do navio.
        /// </summary>
        string Name { get; }

        /// <summary>
        /// O comprimento (length) do navio.
        /// </summary>
        double Length { get; }

        /// <summary>
        /// A largura (width) do navio.
        /// </summary>
        double Width { get; }

        /// <summary>
        /// A Chave Estrangeira que referencia o Nome (ID) do VesselType.
        /// </summary>
        string VesselTypeName { get; }
    }
}