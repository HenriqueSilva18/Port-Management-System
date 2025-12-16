namespace DataModel.Model.PrivacyPolicy;

using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using DomainModel = Domain.Model.PrivacyPolicy;

[Table("UserPolicyAcceptances")]
public class UserPolicyAcceptanceDataModel
{
    [Key]
    public Guid Id { get; set; }
    
    public Guid UserId { get; set; }
    
    public Guid PolicyVersionId { get; set; }
    
    public DateTime AcceptedAt { get; set; }
    
    [MaxLength(50)]
    public string IpAddress { get; set; }
    
    // Navigation properties
    [ForeignKey("PolicyVersionId")]
    public virtual PrivacyPolicyDataModel PolicyVersion { get; set; }
    
    // Empty constructor for EF Core
    public UserPolicyAcceptanceDataModel() { }
    
    // Constructor from domain model
    public UserPolicyAcceptanceDataModel(DomainModel.UserPolicyAcceptance acceptance)
    {
        Id = acceptance.GetId();
        UserId = acceptance.GetUserId();
        PolicyVersionId = acceptance.GetPolicyVersionId();
        AcceptedAt = acceptance.GetAcceptedAt();
        IpAddress = acceptance.GetIpAddress();
    }
}
