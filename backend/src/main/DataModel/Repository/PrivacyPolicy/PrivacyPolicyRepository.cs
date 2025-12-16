namespace DataModel.Repository.PrivacyPolicy;

using Microsoft.EntityFrameworkCore;
using DataModel.Model.PrivacyPolicy;
using Domain.Model.PrivacyPolicy;
using Domain.IRepository.PrivacyPolicy;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

/// <summary>
/// Repository implementation for Privacy Policy
/// </summary>
public class PrivacyPolicyRepository : GenericRepository<PrivacyPolicy>, IPrivacyPolicyRepository
{
    public PrivacyPolicyRepository(PiraeusPortContext context) : base(context)
    {
    }
    
    public async Task<PrivacyPolicy?> GetActivePolicyAsync()
    {
        var dataModel = await _context.Set<PrivacyPolicyDataModel>()
            .Where(p => p.IsActive)
            .FirstOrDefaultAsync();
        
        if (dataModel == null)
            return null;
        
        return ToDomain(dataModel);
    }
    
    public async Task<IEnumerable<PrivacyPolicy>> GetPolicyHistoryAsync()
    {
        var dataModels = await _context.Set<PrivacyPolicyDataModel>()
            .OrderByDescending(p => p.CreatedAt)
            .ToListAsync();
        
        return dataModels.Select(dm => ToDomain(dm));
    }
    
    public async Task<PrivacyPolicy?> GetByIdAsync(Guid id)
    {
        var dataModel = await _context.Set<PrivacyPolicyDataModel>()
            .FirstOrDefaultAsync(p => p.Id == id);
        
        if (dataModel == null)
            return null;
        
        return ToDomain(dataModel);
    }
    
    public async Task<PrivacyPolicy> AddAsync(PrivacyPolicy policy)
    {
        var dataModel = new PrivacyPolicyDataModel(policy);
        _context.Set<PrivacyPolicyDataModel>().Add(dataModel);
        return policy;
    }
    
    public async Task<PrivacyPolicy> UpdateAsync(PrivacyPolicy policy)
    {
        var dataModel = await _context.Set<PrivacyPolicyDataModel>()
            .FirstOrDefaultAsync(p => p.Id == policy.GetId());
        
        if (dataModel != null)
        {
            dataModel.Version = policy.GetVersion();
            dataModel.Title = policy.GetTitle();
            dataModel.Content = policy.GetContent();
            dataModel.EffectiveDate = policy.GetEffectiveDate();
            dataModel.IsActive = policy.GetIsActive();
            
            _context.Entry(dataModel).State = EntityState.Modified;
        }
        
        return policy;
    }
    
    public async Task DeactivateAllPoliciesAsync()
    {
        var activePolicies = await _context.Set<PrivacyPolicyDataModel>()
            .Where(p => p.IsActive)
            .ToListAsync();
        
        foreach (var policy in activePolicies)
        {
            policy.IsActive = false;
        }
    }
    
    public async Task<bool> ExistsAsync(Guid id)
    {
        return await _context.Set<PrivacyPolicyDataModel>()
            .AnyAsync(p => p.Id == id);
    }
    
    private PrivacyPolicy ToDomain(PrivacyPolicyDataModel dataModel)
    {
        return new PrivacyPolicy(
            dataModel.Id,
            dataModel.Version,
            dataModel.Title,
            dataModel.Content,
            dataModel.EffectiveDate,
            dataModel.CreatedBy,
            dataModel.PreviousVersionId
        );
    }
}
