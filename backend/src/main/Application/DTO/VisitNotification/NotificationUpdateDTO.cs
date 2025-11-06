using System;
using System.Collections.Generic;
using Domain.Model.CargoManifest;

namespace Application.DTO.VisitNotification
{
    public class NotificationUpdateDTO
    {
        // Fields allowed for update
        public int CargoVolume { get; set; }
        public string SpecialRequirements { get; set; }
        public DateTime ExpectedArrival { get; set; }
        public DateTime ExpectedDeparture { get; set; }
        public CargoType CargoType { get; set; }
        public CrewInformationInputDTO CrewInfo { get; set; }

        // Constructor to initialize nested objects
        public NotificationUpdateDTO()
        {
            CrewInfo = new CrewInformationInputDTO();
        }
    }
}