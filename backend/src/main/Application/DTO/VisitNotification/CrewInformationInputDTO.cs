using System.Collections.Generic;

namespace Application.DTO.VisitNotification
{
    // Input DTO for CrewInformation (used in POST requests).
    public class CrewInformationInputDTO
    {
        public string CaptainName { get; set; }
        public int NumCrewMembers { get; set; }
        public List<SafetyOfficerInputDTO> SafetyOfficers { get; set; }

        public CrewInformationInputDTO()
        {
            SafetyOfficers = new List<SafetyOfficerInputDTO>();
        }
    }
}