namespace DataModel.Model.PrivacyPolicy;

using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using DomainModel = Domain.Model.PrivacyPolicy;

[Table("PrivacyPolicies")]
public class PrivacyPolicyDataModel
{
    [Key]
    public Guid Id { get; set; }
    
    [Required]
    [MaxLength(50)]
    public string Version { get; set; }
    
    [Required]
    [MaxLength(500)]
    public string Title { get; set; }
    
    [Required]
    public string Content { get; set; }
    
    public DateTime EffectiveDate { get; set; }
    
    public DateTime CreatedAt { get; set; }
    
    public Guid CreatedBy { get; set; }
    
    public bool IsActive { get; set; }
    
    public Guid? PreviousVersionId { get; set; }
    
    // Navigation property
    [ForeignKey("PreviousVersionId")]
    public virtual PrivacyPolicyDataModel? PreviousVersion { get; set; }
    
    // Empty constructor for EF Core
    public PrivacyPolicyDataModel() { }
    
    // Constructor from domain model
    public PrivacyPolicyDataModel(DomainModel.PrivacyPolicy policy)
    {
        Id = policy.GetId();
        Version = policy.GetVersion();
        Title = policy.GetTitle();
        Content = policy.GetContent();
        EffectiveDate = policy.GetEffectiveDate();
        CreatedAt = policy.GetCreatedAt();
        CreatedBy = policy.GetCreatedBy();
        IsActive = policy.GetIsActive();
        PreviousVersionId = policy.GetPreviousVersionId();
    }
}
