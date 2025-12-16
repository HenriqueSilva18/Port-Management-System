namespace Domain.Model.PrivacyPolicy;

using System;
using System.ComponentModel.DataAnnotations;

// Represents a version of the Privacy Policy
public class PrivacyPolicy
{
    // Primary Key
    [Key]
    public Guid Id { get; private set; }
    
    // Version number (e.g., "1.0", "1.1", "2.0")
    [Required]
    [MaxLength(50)]
    public string Version { get; private set; }
    
    // Policy title
    [Required]
    [MaxLength(500)]
    public string Title { get; private set; }
    
    // Full policy content (HTML/Markdown)
    [Required]
    public string Content { get; private set; }
    
    // When this version takes effect
    public DateTime EffectiveDate { get; private set; }
    
    // When this version was created
    public DateTime CreatedAt { get; private set; }
    
    // Who created this version (Admin User ID)
    public Guid CreatedBy { get; private set; }
    
    // Is this the current active version?
    public bool IsActive { get; private set; }
    
    // Link to previous version (for audit trail)
    public Guid? PreviousVersionId { get; private set; }
    
    // Private constructor for EF Core
    private PrivacyPolicy() { }
    
    // Public constructor for creating a new privacy policy version
    public PrivacyPolicy(
        Guid id,
        string version,
        string title,
        string content,
        DateTime effectiveDate,
        Guid createdBy,
        Guid? previousVersionId = null)
    {
        // Validation
        if (id == Guid.Empty)
            throw new ArgumentException("Privacy Policy ID cannot be empty.");
        
        if (string.IsNullOrWhiteSpace(version) || version.Length > 50)
            throw new ArgumentException("Version must be provided and cannot exceed 50 characters.");
        
        if (string.IsNullOrWhiteSpace(title) || title.Length > 500)
            throw new ArgumentException("Title must be provided and cannot exceed 500 characters.");
        
        if (string.IsNullOrWhiteSpace(content))
            throw new ArgumentException("Content must be provided.");
        
        if (createdBy == Guid.Empty)
            throw new ArgumentException("CreatedBy (Admin User ID) cannot be empty.");
        
        // Assign values
        this.Id = id;
        this.Version = version;
        this.Title = title;
        this.Content = content;
        this.EffectiveDate = effectiveDate;
        this.CreatedAt = DateTime.UtcNow;
        this.CreatedBy = createdBy;
        this.IsActive = false; // Will be set to true when published
        this.PreviousVersionId = previousVersionId;
    }
    
    // Activate this version (deactivates others)
    public void Activate()
    {
        this.IsActive = true;
    }
    
    // Deactivate this version
    public void Deactivate()
    {
        this.IsActive = false;
    }
    
    // Update metadata (for draft policies)
    public bool UpdateMetadata(string version, string title, DateTime effectiveDate)
    {
        if (string.IsNullOrWhiteSpace(version) || version.Length > 50)
            return false;
        
        if (string.IsNullOrWhiteSpace(title) || title.Length > 500)
            return false;
        
        this.Version = version;
        this.Title = title;
        this.EffectiveDate = effectiveDate;
        return true;
    }
    
    // Update content (for draft policies)
    public bool UpdateContent(string content)
    {
        if (string.IsNullOrWhiteSpace(content))
            return false;
        
        this.Content = content;
        return true;
    }
    
    // Getters for interface compatibility
    public Guid GetId() => this.Id;
    public string GetVersion() => this.Version;
    public string GetTitle() => this.Title;
    public string GetContent() => this.Content;
    public DateTime GetEffectiveDate() => this.EffectiveDate;
    public DateTime GetCreatedAt() => this.CreatedAt;
    public Guid GetCreatedBy() => this.CreatedBy;
    public bool GetIsActive() => this.IsActive;
    public Guid? GetPreviousVersionId() => this.PreviousVersionId;
}
