namespace Application.DTO.VisitNotification
{
    // Input DTO for SafetyOfficer (used in POST requests).
    public class SafetyOfficerInputDTO
    {
        public string CitizenId { get; set; }
        public string Name { get; set; }
        public string Nationality { get; set; }

        public SafetyOfficerInputDTO() {}
    }
}