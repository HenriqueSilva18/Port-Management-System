import { ValidationError } from '../../shared/errors';

/**
 * Value Object for Incident Type Code
 * Validates and encapsulates the unique alpha-numeric identifier for incident types
 * Format: T-INC followed by 3 digits (e.g., T-INC001)
 */
export class IncidentTypeCode {
    private static readonly PATTERN = /^T-INC\d{3}$/;
    private readonly value: string;

    constructor(value: string) {
        if (!value || value.trim().length === 0) {
            throw new ValidationError('code', 'Incident type code is required');
        }

        const trimmedValue = value.trim().toUpperCase();

        if (!IncidentTypeCode.PATTERN.test(trimmedValue)) {
            throw new ValidationError(
                'code',
                'Incident type code must follow format T-INC001 (T-INC followed by 3 digits)'
            );
        }

        this.value = trimmedValue;
    }

    /**
     * Get the string value of the code
     */
    getValue(): string {
        return this.value;
    }

    /**
     * Check equality with another IncidentTypeCode
     */
    equals(other: IncidentTypeCode): boolean {
        return this.value === other.value;
    }

    /**
     * Convert to string
     */
    toString(): string {
        return this.value;
    }

    /**
     * Generate a new incident type code from a sequential number
     * @param sequenceNumber The sequential number (1-999)
     */
    static generate(sequenceNumber: number): IncidentTypeCode {
        if (sequenceNumber < 1 || sequenceNumber > 999) {
            throw new ValidationError('sequenceNumber', 'Sequence number must be between 1 and 999');
        }
        const code = `T-INC${sequenceNumber.toString().padStart(3, '0')}`;
        return new IncidentTypeCode(code);
    }

    /**
     * Validate if a string matches the incident type code pattern
     */
    static isValid(value: string): boolean {
        return IncidentTypeCode.PATTERN.test(value?.trim()?.toUpperCase() || '');
    }
}
