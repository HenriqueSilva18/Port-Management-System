namespace Domain.IRepository.PrivacyPolicy;

using Domain.Model.PrivacyPolicy;
using System;
using System.Collections.Generic;
using System.Threading.Tasks;

// Interface for the Privacy Policy Repository
public interface IPrivacyPolicyRepository : IGenericRepository<PrivacyPolicy>
{
    // Gets the currently active privacy policy
    Task<PrivacyPolicy?> GetActivePolicyAsync();
    
    // Gets all privacy policy versions ordered by creation date (newest first)
    Task<IEnumerable<PrivacyPolicy>> GetPolicyHistoryAsync();
    
    // Gets a privacy policy by its unique ID
    Task<PrivacyPolicy?> GetByIdAsync(Guid id);
    
    // Adds a new privacy policy version
    Task<PrivacyPolicy> AddAsync(PrivacyPolicy policy);
    
    // Updates an existing privacy policy
    Task<PrivacyPolicy> UpdateAsync(PrivacyPolicy policy);
    
    // Deactivates all active policies (helper for activating a new one)
    Task DeactivateAllPoliciesAsync();
    
    // Checks if a policy exists by ID
    Task<bool> ExistsAsync(Guid id);
}
