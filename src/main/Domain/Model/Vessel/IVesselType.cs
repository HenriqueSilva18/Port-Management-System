namespace Domain.Model.Vessel
{
    /// <summary>
    /// Define o contrato público para um Tipo de Navio (VesselType).
    /// </summary>
    public interface IVesselType
    {
        /// <summary>
        /// O identificador único (Chave Primária) do tipo de navio.
        /// </summary>
        string Name { get; }

        /// <summary>
        /// A descrição do tipo de navio.
        /// </summary>
        string Description { get; }
    }
}