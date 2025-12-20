/**
 * Privacy Policy Mapper
 * Converts between domain entities and DTOs
 */

import { PrivacyPolicy } from '../../domain/entities/PrivacyPolicy';
import { PolicyAcceptance } from '../../domain/entities/PolicyAcceptance';
import { PrivacyPolicyDTO, UserPolicyAcceptanceDTO } from '../dtos/PrivacyPolicyDTO';

export class PrivacyPolicyMapper {
    /**
     * Convert PrivacyPolicy entity to DTO
     */
    static toDTO(policy: PrivacyPolicy): PrivacyPolicyDTO {
        return {
            id: policy.getId().getValue(),
            version: policy.getVersion(),
            title: policy.getTitle(),
            content: policy.getContent(),
            effectiveDate: policy.getEffectiveDate().toISOString(),
            createdAt: policy.getCreatedAt().toISOString(),
            createdBy: policy.getCreatedBy(),
            isActive: policy.getIsActive(),
            previousVersionId: policy.getPreviousVersionId()
        };
    }

    /**
     * Convert array of PrivacyPolicy entities to DTOs
     */
    static toDTOArray(policies: PrivacyPolicy[]): PrivacyPolicyDTO[] {
        return policies.map(policy => this.toDTO(policy));
    }

    /**
     * Convert PolicyAcceptance entity to DTO
     */
    static acceptanceToDTO(acceptance: PolicyAcceptance): UserPolicyAcceptanceDTO {
        return {
            id: acceptance.getId(),
            userId: acceptance.getUserId(),
            policyVersionId: acceptance.getPolicyVersionId(),
            acceptedAt: acceptance.getAcceptedAt().toISOString(),
            ipAddress: acceptance.getIpAddress()
        };
    }
}
