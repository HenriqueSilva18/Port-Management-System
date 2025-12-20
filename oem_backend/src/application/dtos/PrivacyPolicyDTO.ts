/**
 * Data Transfer Objects for Privacy Policy
 * Used for API communication and data transfer between layers
 */

/**
 * Complete privacy policy DTO (response)
 */
export interface PrivacyPolicyDTO {
    id: string;
    version: string;
    title: string;
    content: string;
    effectiveDate: string; // ISO 8601 date string
    createdAt: string; // ISO 8601 date string
    createdBy: string;
    isActive: boolean;
    previousVersionId: string | null;
}

/**
 * DTO for creating a new privacy policy
 */
export interface CreatePolicyDTO {
    version: string;
    title: string;
    content: string;
    effectiveDate: string; // ISO 8601 date string
}

/**
 * DTO for accepting a privacy policy
 */
export interface AcceptPolicyDTO {
    policyVersionId: string;
}

/**
 * DTO for user's policy acceptance record
 */
export interface UserPolicyAcceptanceDTO {
    id: string;
    userId: string;
    policyVersionId: string;
    acceptedAt: string; // ISO 8601 date string
    ipAddress: string;
}

/**
 * DTO for policy acceptance status check
 */
export interface PolicyAcceptanceStatusDTO {
    needsAcceptance: boolean;
    currentPolicy: PrivacyPolicyDTO | null;
    hasAccepted: boolean;
}

/**
 * DTO for policy acceptance statistics
 */
export interface PolicyAcceptanceStatsDTO {
    policyVersionId: string;
    acceptanceCount: number;
}
