namespace Domain.IRepository.PrivacyPolicy;

using Domain.Model.PrivacyPolicy;
using System;
using System.Collections.Generic;
using System.Threading.Tasks;

// Interface for the User Policy Acceptance Repository
public interface IUserPolicyAcceptanceRepository : IGenericRepository<UserPolicyAcceptance>
{
    // Gets all acceptances for a specific user
    Task<IEnumerable<UserPolicyAcceptance>> GetByUserIdAsync(Guid userId);
    
    // Gets the latest policy acceptance for a user
    Task<UserPolicyAcceptance?> GetLatestAcceptanceByUserIdAsync(Guid userId);
    
    // Checks if a user has accepted a specific policy version
    Task<bool> HasUserAcceptedPolicyAsync(Guid userId, Guid policyVersionId);
    
    // Adds a new acceptance record
    Task<UserPolicyAcceptance> AddAsync(UserPolicyAcceptance acceptance);
    
    // Gets acceptance statistics for a policy version (count of users who accepted)
    Task<int> GetAcceptanceCountAsync(Guid policyVersionId);
}
