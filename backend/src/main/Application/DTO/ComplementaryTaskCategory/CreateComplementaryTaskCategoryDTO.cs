namespace Application.DTO.ComplementaryTaskCategory
{
    public class CreateComplementaryTaskCategoryDTO
    {
        public string Name { get; set; }
        public string Description { get; set; }
        public int? DefaultDurationMinutes { get; set; }
    }
}
