namespace Domain.Model.PrivacyPolicy;

using System;
using System.ComponentModel.DataAnnotations;

// Tracks user acceptance of privacy policy versions
public class UserPolicyAcceptance
{
    // Primary Key
    [Key]
    public Guid Id { get; private set; }
    
    // User who accepted the policy
    public Guid UserId { get; private set; }
    
    // Which policy version was accepted
    public Guid PolicyVersionId { get; private set; }
    
    // When the user accepted
    public DateTime AcceptedAt { get; private set; }
    
    // IP address for audit trail
    [MaxLength(50)]
    public string IpAddress { get; private set; }
    
    // Private constructor for EF Core
    private UserPolicyAcceptance() { }
    
    // Public constructor for creating a new acceptance record
    public UserPolicyAcceptance(
        Guid id,
        Guid userId,
        Guid policyVersionId,
        string ipAddress)
    {
        // Validation
        if (id == Guid.Empty)
            throw new ArgumentException("Acceptance ID cannot be empty.");
        
        if (userId == Guid.Empty)
            throw new ArgumentException("User ID cannot be empty.");
        
        if (policyVersionId == Guid.Empty)
            throw new ArgumentException("Policy Version ID cannot be empty.");
        
        // IP address is optional but if provided should not exceed length
        if (!string.IsNullOrEmpty(ipAddress) && ipAddress.Length > 50)
            throw new ArgumentException("IP Address cannot exceed 50 characters.");
        
        // Assign values
        this.Id = id;
        this.UserId = userId;
        this.PolicyVersionId = policyVersionId;
        this.AcceptedAt = DateTime.UtcNow;
        this.IpAddress = ipAddress ?? string.Empty;
    }
    
    // Getters for interface compatibility
    public Guid GetId() => this.Id;
    public Guid GetUserId() => this.UserId;
    public Guid GetPolicyVersionId() => this.PolicyVersionId;
    public DateTime GetAcceptedAt() => this.AcceptedAt;
    public string GetIpAddress() => this.IpAddress;
}
