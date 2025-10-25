using System.Collections.Generic;
using System.Linq;
using Domain.Model.Qualification;

namespace Application.DTO.Qualification
{
    public class QualificationDTO
    {
        public string Code { get; set; }
        public string Name { get; set; }

        public static QualificationDTO ToDTO(IQualification qualification)
        {
            return new QualificationDTO
            {
                Code = qualification.Code.Value,
                Name = qualification.Name
            };
        }
        
        public static IEnumerable<QualificationDTO> ToDTO(IEnumerable<IQualification> qualifications)
        {
            var dtos = new List<QualificationDTO>();
            foreach (var qualification in qualifications)
            {
                dtos.Add(ToDTO(qualification));
            }
            return dtos;
        }
    }
}
