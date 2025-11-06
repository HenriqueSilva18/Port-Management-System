using Application.DTO.Qualification;
 using System.Collections.Generic;
 using System.Threading.Tasks;
 
 namespace Application.Services.Qualification
 {
     public interface IQualificationService
     {
         Task<QualificationDTO> CreateQualificationAsync(NameQualificationDTO nameQualificationDto);
 
         Task<QualificationDTO> UpdateQualificationAsync(string code, NameQualificationDTO nameQualificationDTO);

         Task<IEnumerable<QualificationDTO>> GetQualificationsAsync(string? code, string? name);
         
         Task<QualificationDTO> GetQualificationByCodeAsync(string code);
         
         // Added Delete method
         Task<bool> DeleteQualificationAsync(string code);
     }
 }