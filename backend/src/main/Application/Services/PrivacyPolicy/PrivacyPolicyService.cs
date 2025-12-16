namespace Application.Services.PrivacyPolicy;

using Application.DTO.PrivacyPolicy;
using DataModel.UnitOfWork;
using Domain.IRepository.PrivacyPolicy;
using DomainModel = Domain.Model.PrivacyPolicy;
using Microsoft.Extensions.Logging;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

public class PrivacyPolicyService : IPrivacyPolicyService
{
    private readonly IUnitOfWork _unitOfWork;
    private readonly IPrivacyPolicyRepository _policyRepository;
    private readonly IUserPolicyAcceptanceRepository _acceptanceRepository;
    private readonly ILogger<PrivacyPolicyService> _logger;
    
    public PrivacyPolicyService(
        IUnitOfWork unitOfWork,
        IPrivacyPolicyRepository policyRepository,
        IUserPolicyAcceptanceRepository acceptanceRepository,
        ILogger<PrivacyPolicyService> logger)
    {
        _unitOfWork = unitOfWork;
        _policyRepository = policyRepository;
        _acceptanceRepository = acceptanceRepository;
        _logger = logger;
    }
    
    public async Task<PrivacyPolicyDTO?> GetCurrentPolicyAsync()
    {
        try
        {
            var policy = await _policyRepository.GetActivePolicyAsync();
            return policy != null ? ToDTO(policy) : null;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error getting current privacy policy");
            throw;
        }
    }
    
    public async Task<List<PrivacyPolicyDTO>> GetPolicyHistoryAsync()
    {
        try
        {
            var policies = await _policyRepository.GetPolicyHistoryAsync();
            return policies.Select(ToDTO).ToList();
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error getting policy history");
            throw;
        }
    }
    
    public async Task<PolicyAcceptanceStatusDTO> GetAcceptanceStatusAsync(Guid userId)
    {
        try
        {
            var currentPolicy = await _policyRepository.GetActivePolicyAsync();
            
            if (currentPolicy == null)
            {
                return new PolicyAcceptanceStatusDTO
                {
                    NeedsAcceptance = false,
                    CurrentPolicy = null,
                    HasAccepted = true
                };
            }
            
            var hasAccepted = await _acceptanceRepository.HasUserAcceptedPolicyAsync(
                userId,
                currentPolicy.GetId()
            );
            
            return new PolicyAcceptanceStatusDTO
            {
                NeedsAcceptance = !hasAccepted,
                CurrentPolicy = ToDTO(currentPolicy),
                HasAccepted = hasAccepted
            };
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error checking acceptance status for user {UserId}", userId);
            throw;
        }
    }
    
    public async Task<UserPolicyAcceptanceDTO> AcceptPolicyAsync(Guid userId, Guid policyId, string ipAddress)
    {
        try
        {
            // Check if already accepted
            var alreadyAccepted = await _acceptanceRepository.HasUserAcceptedPolicyAsync(userId, policyId);
            if (alreadyAccepted)
            {
                throw new InvalidOperationException("User has already accepted this policy version");
            }
            
            // Create acceptance record
            var acceptance = new DomainModel.UserPolicyAcceptance(
                Guid.NewGuid(),
                userId,
                policyId,
                ipAddress
            );
            
            await _acceptanceRepository.AddAsync(acceptance);
            await _unitOfWork.CompleteAsync();

            
            _logger.LogInformation("User {UserId} accepted policy {PolicyId}", userId, policyId);
            
            return ToAcceptanceDTO(acceptance);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error recording policy acceptance for user {UserId}", userId);
            throw;
        }
    }
    
    public async Task<PrivacyPolicyDTO> CreatePolicyAsync(CreatePolicyDTO dto, Guid adminId)
    {
        try
        {
            // Get current active policy to link as previous version
            var currentPolicy = await _policyRepository.GetActivePolicyAsync();
            
            // Create new policy
            var newPolicy = new DomainModel.PrivacyPolicy(
                Guid.NewGuid(),
                dto.Version,
                dto.Title,
                dto.Content,
                dto.EffectiveDate,
                adminId,
                currentPolicy?.GetId()
            );
            
            // Deactivate all existing policies
            await _policyRepository.DeactivateAllPoliciesAsync();
            
            // Activate and add the new policy
            newPolicy.Activate();
            await _policyRepository.AddAsync(newPolicy);
            await _unitOfWork.CompleteAsync();

            
            _logger.LogInformation("New privacy policy version {Version} created by admin {AdminId}", 
                dto.Version, adminId);
            
            return ToDTO(newPolicy);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error creating new privacy policy");
            throw;
        }
    }
    
    public async Task<int> GetAcceptanceCountAsync(Guid policyVersionId)
    {
        try
        {
            return await _acceptanceRepository.GetAcceptanceCountAsync(policyVersionId);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error getting acceptance count for policy {PolicyId}", policyVersionId);
            throw;
        }
    }
    
    // Helper methods for DTO conversion
    private PrivacyPolicyDTO ToDTO(DomainModel.PrivacyPolicy policy)
    {
        return new PrivacyPolicyDTO
        {
            Id = policy.GetId().ToString(),
            Version = policy.GetVersion(),
            Title = policy.GetTitle(),
            Content = policy.GetContent(),
            EffectiveDate = policy.GetEffectiveDate(),
            CreatedAt = policy.GetCreatedAt(),
            CreatedBy = policy.GetCreatedBy().ToString(),
            IsActive = policy.GetIsActive(),
            PreviousVersionId = policy.GetPreviousVersionId()?.ToString()
        };
    }
    
    private UserPolicyAcceptanceDTO ToAcceptanceDTO(DomainModel.UserPolicyAcceptance acceptance)
    {
        return new UserPolicyAcceptanceDTO
        {
            Id = acceptance.GetId().ToString(),
            UserId = acceptance.GetUserId().ToString(),
            PolicyVersionId = acceptance.GetPolicyVersionId().ToString(),
            AcceptedAt = acceptance.GetAcceptedAt(),
            IpAddress = acceptance.GetIpAddress()
        };
    }
}
