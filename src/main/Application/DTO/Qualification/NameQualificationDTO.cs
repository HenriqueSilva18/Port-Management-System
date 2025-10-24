using Microsoft.AspNetCore.Mvc;

namespace Application.DTO.Qualification;
    
[Bind("Name")]
public class NameQualificationDTO
{
    public string Name { get; set; }

}