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
/// Repository implementation for User Policy Acceptance tracking
/// </summary>
public class UserPolicyAcceptanceRepository : GenericRepository<UserPolicyAcceptance>, IUserPolicyAcceptanceRepository
{
    public UserPolicyAcceptanceRepository(PiraeusPortContext context) : base(context)
    {
    }
    
    public async Task<IEnumerable<UserPolicyAcceptance>> GetByUserIdAsync(Guid userId)
    {
        var dataModels = await _context.Set<UserPolicyAcceptanceDataModel>()
            .Where(a => a.UserId == userId)
            .OrderByDescending(a => a.AcceptedAt)
            .ToListAsync();
        
        return dataModels.Select(dm => ToDomain(dm));
    }
    
    public async Task<UserPolicyAcceptance?> GetLatestAcceptanceByUserIdAsync(Guid userId)
    {
        var dataModel = await _context.Set<UserPolicyAcceptanceDataModel>()
            .Where(a => a.UserId == userId)
            .OrderByDescending(a => a.AcceptedAt)
            .FirstOrDefaultAsync();
        
        if (dataModel == null)
            return null;
        
        return ToDomain(dataModel);
    }
    
    public async Task<bool> HasUserAcceptedPolicyAsync(Guid userId, Guid policyVersionId)
    {
        return await _context.Set<UserPolicyAcceptanceDataModel>()
            .AnyAsync(a => a.UserId == userId && a.PolicyVersionId == policyVersionId);
    }
    
    public async Task<UserPolicyAcceptance> AddAsync(UserPolicyAcceptance acceptance)
    {
        var dataModel = new UserPolicyAcceptanceDataModel(acceptance);
        _context.Set<UserPolicyAcceptanceDataModel>().Add(dataModel);
        return acceptance;
    }
    
    public async Task<int> GetAcceptanceCountAsync(Guid policyVersionId)
    {
        return await _context.Set<UserPolicyAcceptanceDataModel>()
            .Where(a => a.PolicyVersionId == policyVersionId)
            .CountAsync();
    }
    
    private UserPolicyAcceptance ToDomain(UserPolicyAcceptanceDataModel dataModel)
    {
        return new UserPolicyAcceptance(
            dataModel.Id,
            dataModel.UserId,
            dataModel.PolicyVersionId,
            dataModel.IpAddress
        );
    }
}
