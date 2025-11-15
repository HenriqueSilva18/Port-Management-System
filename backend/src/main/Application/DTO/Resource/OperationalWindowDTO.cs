namespace Application.DTO.Resource
{
    public class OperationalWindowDTO
    {
        public string Day { get; set; }          // "Monday", "TUESDAY", etc.
        public string StartTime { get; set; }    // "08:00"
        public string EndTime { get; set; }      // "20:00"
    }
}