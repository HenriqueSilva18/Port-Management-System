import { PrivacyPolicy } from '../entities/PrivacyPolicy';
import { PolicyAcceptance } from '../entities/PolicyAcceptance';
import { PrivacyPolicyId } from '../value-objects/PrivacyPolicyId';

/**
 * Repository interface for Privacy Policies
 * Defines contract for persistence operations
 * Implementation will be in infrastructure layer
 */
export interface IPrivacyPolicyRepository {
    /**
     * Save a new privacy policy
     */
    save(policy: PrivacyPolicy): Promise<PrivacyPolicy>;

    /**
     * Find privacy policy by ID
     */
    findById(id: PrivacyPolicyId): Promise<PrivacyPolicy | null>;

    /**
     * Get the currently active privacy policy
     */
    findActivePolicy(): Promise<PrivacyPolicy | null>;

    /**
     * Get all privacy policy versions ordered by creation date (newest first)
     */
    findPolicyHistory(): Promise<PrivacyPolicy[]>;

    /**
     * Update an existing privacy policy
     */
    update(policy: PrivacyPolicy): Promise<PrivacyPolicy>;

    /**
     * Deactivate all active policies
     */
    deactivateAllPolicies(): Promise<void>;

    /**
     * Check if a policy exists by ID
     */
    exists(id: PrivacyPolicyId): Promise<boolean>;

    /**
     * Count total policies
     */
    count(): Promise<number>;

    // Policy Acceptance methods

    /**
     * Save a policy acceptance record
     */
    saveAcceptance(acceptance: PolicyAcceptance): Promise<PolicyAcceptance>;

    /**
     * Find acceptance by user and policy
     */
    findAcceptance(userId: string, policyId: PrivacyPolicyId): Promise<PolicyAcceptance | null>;

    /**
     * Find the latest acceptance by user
     */
    findLatestAcceptanceByUser(userId: string): Promise<PolicyAcceptance | null>;

    /**
     * Count acceptances for a policy
     */
    countAcceptances(policyId: PrivacyPolicyId): Promise<number>;
}
