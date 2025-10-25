namespace Application.DTO.HumanResource
{
    using Application.DTO.Qualification;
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

        public StaffMemberDTO()
        {
            Qualifications = new List<QualificationDTO>();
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
                // CORREÇÃO: Converter explicitamente o Enum para string
                CurrentStatus = staff.CurrentStatus.ToString(), 
                Qualifications = staff.Qualifications != null
                    ? QualificationDTO.ToDTO(staff.Qualifications).ToList()
                    : new List<QualificationDTO>()
            };
        }

        public static IEnumerable<StaffMemberDTO> ToDTO(IEnumerable<StaffMember> staffMembers)
        {
            return staffMembers?.Select(ToDTO).Where(dto => dto != null) ?? Enumerable.Empty<StaffMemberDTO>();
        }
    }
}