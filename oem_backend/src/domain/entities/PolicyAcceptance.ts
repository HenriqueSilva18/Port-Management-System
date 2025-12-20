/**
 * Policy Acceptance Entity
 * Represents a user's acceptance of a privacy policy version
 * Domain entity with business logic - framework independent
 */

import { ValidationError } from '../../shared/errors';

/**
 * Policy Acceptance Entity
 */
export class PolicyAcceptance {
    private id: string;
    private userId: string;
    private policyVersionId: string;
    private acceptedAt: Date;
    private ipAddress: string;

    constructor(props: {
        id: string;
        userId: string;
        policyVersionId: string;
        ipAddress: string;
        acceptedAt?: Date;
    }) {
        this.id = props.id;
        this.userId = props.userId;
        this.policyVersionId = props.policyVersionId;
        this.ipAddress = props.ipAddress;
        this.acceptedAt = props.acceptedAt ?? new Date();

        this.validate();
    }

    /**
     * Validate policy acceptance data
     */
    validate(): void {
        if (!this.id || this.id.trim().length === 0) {
            throw new ValidationError('id', 'ID is required');
        }

        if (!this.userId || this.userId.trim().length === 0) {
            throw new ValidationError('userId', 'User ID is required');
        }

        if (!this.policyVersionId || this.policyVersionId.trim().length === 0) {
            throw new ValidationError('policyVersionId', 'Policy version ID is required');
        }

        if (!this.ipAddress || this.ipAddress.trim().length === 0) {
            throw new ValidationError('ipAddress', 'IP address is required');
        }
    }

    // Getters
    getId(): string {
        return this.id;
    }

    getUserId(): string {
        return this.userId;
    }

    getPolicyVersionId(): string {
        return this.policyVersionId;
    }

    getAcceptedAt(): Date {
        return new Date(this.acceptedAt);
    }

    getIpAddress(): string {
        return this.ipAddress;
    }
}
