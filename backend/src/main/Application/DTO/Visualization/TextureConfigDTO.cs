namespace Application.DTO.Visualization
{
    public class TextureConfigDTO
    {
        public int Id { get; set; }
        public string ObjectType { get; set; } = string.Empty;
        public string? ObjectId { get; set; }
        public string ColorMap { get; set; } = string.Empty;
        public string? RoughnessMap { get; set; }
        public string? BumpMap { get; set; }
        public string? NormalMap { get; set; }
        public double RepeatU { get; set; }
        public double RepeatV { get; set; }
        public string BaseColor { get; set; } = string.Empty;
        public double? Metalness { get; set; }
        public double? Roughness { get; set; }
    }
}
