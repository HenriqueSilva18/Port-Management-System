namespace Application.Services.PrivacyPolicy;

using Application.DTO.PrivacyPolicy;
using System;
using System.Collections.Generic;
using System.Threading.Tasks;

public interface IPrivacyPolicyService
{
    // Public methods (no auth required)
    Task<PrivacyPolicyDTO?> GetCurrentPolicyAsync();
    Task<List<PrivacyPolicyDTO>> GetPolicyHistoryAsync();
    
    // Authenticated user methods
    Task<PolicyAcceptanceStatusDTO> GetAcceptanceStatusAsync(Guid userId);
    Task<UserPolicyAcceptanceDTO> AcceptPolicyAsync(Guid userId, Guid policyId, string ipAddress);
    
    // Admin methods
    Task<PrivacyPolicyDTO> CreatePolicyAsync(CreatePolicyDTO dto, Guid adminId);
    Task<int> GetAcceptanceCountAsync(Guid policyVersionId);
}
