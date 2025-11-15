namespace Application.DTO.HumanResource
{
    using Application.DTO.Qualification;
    using Application.DTO.Resource;
    using Domain.Model.HumanResource;
    using System.Collections.Generic;
    using System.Linq;

    public class StaffMemberDTO
    {
        public string MecanographicNumber { get; set; }
        public string Name { get; set; }
        public string Email { get; set; }
        public string Phone { get; set; }
        public string CurrentStatus { get; set; }
        public List<QualificationDTO> Qualifications { get; set; }
        public List<OperationalWindowDTO> OperationalWindows { get; set; }

        public StaffMemberDTO()
        {
            Qualifications = new List<QualificationDTO>();
            OperationalWindows = new List<OperationalWindowDTO>();
        }

        public static StaffMemberDTO ToDTO(StaffMember staff)
        {
            if (staff == null)
            {
                return null;
            }

            return new StaffMemberDTO
            {
                MecanographicNumber = staff.MecanographicNumber,
                Name = staff.Name,
                Email = staff.Email,
                Phone = staff.Phone,
                CurrentStatus = staff.CurrentStatus.ToString(), 
                Qualifications = staff.Qualifications != null
                    ? QualificationDTO.ToDTO(staff.Qualifications).ToList()
                    : new List<QualificationDTO>(),
                OperationalWindows = staff.OperationalWindows != null
                    ? staff.OperationalWindows.Select(ow => new OperationalWindowDTO
                    {
                        Day = ow.Day.ToString(),
                        StartTime = ow.Start.ToString(@"hh\:mm"),
                        EndTime = ow.End.ToString(@"hh\:mm")
                    }).ToList()
                    : new List<OperationalWindowDTO>()
            };
        }

        public static IEnumerable<StaffMemberDTO> ToDTO(IEnumerable<StaffMember> staffMembers)
        {
            return staffMembers?.Select(ToDTO).Where(dto => dto != null) ?? Enumerable.Empty<StaffMemberDTO>();
        }
    }
}