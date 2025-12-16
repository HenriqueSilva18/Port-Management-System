namespace Application.DTO.PrivacyPolicy;

using System;

public class PrivacyPolicyDTO
{
    public string Id { get; set; } = string.Empty;
    public string Version { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string Content { get; set; } = string.Empty;
    public DateTime EffectiveDate { get; set; }
    public DateTime CreatedAt { get; set; }
    public string CreatedBy { get; set; } = string.Empty;
    public bool IsActive { get; set; }
    public string? PreviousVersionId { get; set; }
}

public class CreatePolicyDTO
{
    public string Version { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string Content { get; set; } = string.Empty;
    public DateTime EffectiveDate { get; set; }
}

public class UserPolicyAcceptanceDTO
{
    public string Id { get; set; } = string.Empty;
    public string UserId { get; set; } = string.Empty;
    public string PolicyVersionId { get; set; } = string.Empty;
    public DateTime AcceptedAt { get; set; }
    public string IpAddress { get; set; } = string.Empty;
}

public class AcceptPolicyDTO
{
    public string PolicyVersionId { get; set; } = string.Empty;
}

public class PolicyAcceptanceStatusDTO
{
    public bool NeedsAcceptance { get; set; }
    public PrivacyPolicyDTO? CurrentPolicy { get; set; }
    public bool HasAccepted { get; set; }
}
