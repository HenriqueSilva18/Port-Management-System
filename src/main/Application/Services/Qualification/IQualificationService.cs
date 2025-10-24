using Application.DTO.Qualification;
 using System.Collections.Generic;
 using System.Threading.Tasks;
 
 namespace Application.Services.Qualification
 {
     public interface IQualificationService
     {
         Task<QualificationDTO> CreateQualificationAsync(QualificationDTO qualificationDTO);
 
         Task<QualificationDTO> UpdateQualificationAsync(string code, QualificationDTO qualificationDTO);
 
         Task<QualificationDTO> GetQualificationByCodeAsync(string code);
         
         Task<IEnumerable<QualificationDTO>> GetQualificationsAsync(string code, string name);
 
         // Added Delete method
         Task<bool> DeleteQualificationAsync(string code);
     }
 }