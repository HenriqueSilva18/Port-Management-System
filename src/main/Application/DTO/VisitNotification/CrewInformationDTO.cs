using System.Collections.Generic;

namespace Application.DTO.VisitNotification
{
    // // DTO for the CrewInformation Value Object.
    public class CrewInformationDTO
    {
        public string CaptainName { get; set; }
        public int NumCrewMembers { get; set; }
        public List<SafetyOfficerDTO> SafetyOfficers { get; set; }

        public CrewInformationDTO()
        {
            SafetyOfficers = new List<SafetyOfficerDTO>();
        }
    }
}