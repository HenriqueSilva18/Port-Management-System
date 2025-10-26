namespace Application.DTO.VisitNotification
{
    // DTO for the SafetyOfficer Value Object (used for OUTPUT).
    public class SafetyOfficerDTO
    {
        // Identifier (e.g., "SAF0000001")
        public string Id { get; set; } 
        public string Name { get; set; }
        public string Nationality { get; set; }

        public SafetyOfficerDTO() {}
    }
}