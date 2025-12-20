/**
 * Privacy Policy ID Value Object
 * Unique identifier for privacy policies
 * Format: PP0000001
 */

import { ValidationError } from '../../shared/errors';

export class PrivacyPolicyId {
    private readonly value: string;

    constructor(value: string) {
        if (!PrivacyPolicyId.isValid(value)) {
            throw new ValidationError('PrivacyPolicyId', `Invalid privacy policy ID format: ${value}. Expected format: PP0000001`);
        }
        this.value = value;
    }

    static isValid(value: string): boolean {
        return /^PP\d{7}$/.test(value);
    }

    static create(sequenceNumber: number): PrivacyPolicyId {
        if (sequenceNumber < 1 || sequenceNumber > 9999999) {
            throw new ValidationError('PrivacyPolicyId', 'Sequence number must be between 1 and 9999999');
        }
        const paddedNumber = sequenceNumber.toString().padStart(7, '0');
        return new PrivacyPolicyId(`PP${paddedNumber}`);
    }

    getValue(): string {
        return this.value;
    }

    toString(): string {
        return this.value;
    }

    equals(other: PrivacyPolicyId): boolean {
        return this.value === other.value;
    }
}
