/**
 * Privacy Policy Entity
 * Represents a version of the privacy policy
 * Domain entity with business logic - framework independent
 */

import { PrivacyPolicyId } from '../value-objects/PrivacyPolicyId';
import { ValidationError } from '../../shared/errors';

/**
 * Privacy Policy Entity
 */
export class PrivacyPolicy {
    private id: PrivacyPolicyId;
    private version: string;
    private title: string;
    private content: string;
    private effectiveDate: Date;
    private createdAt: Date;
    private createdBy: string;
    private isActive: boolean;
    private previousVersionId: string | null;

    constructor(props: {
        id: PrivacyPolicyId;
        version: string;
        title: string;
        content: string;
        effectiveDate: Date;
        createdBy: string;
        isActive?: boolean;
        previousVersionId?: string | null;
        createdAt?: Date;
    }) {
        this.id = props.id;
        this.version = props.version;
        this.title = props.title;
        this.content = props.content;
        this.effectiveDate = props.effectiveDate;
        this.createdBy = props.createdBy;
        this.isActive = props.isActive ?? false;
        this.previousVersionId = props.previousVersionId ?? null;
        this.createdAt = props.createdAt ?? new Date();

        this.validate();
    }

    /**
     * Validate privacy policy data
     */
    validate(): void {
        if (!this.version || this.version.trim().length === 0) {
            throw new ValidationError('version', 'Version is required');
        }

        if (this.version.length > 50) {
            throw new ValidationError('version', 'Version cannot exceed 50 characters');
        }

        if (!this.title || this.title.trim().length === 0) {
            throw new ValidationError('title', 'Title is required');
        }

        if (this.title.length > 500) {
            throw new ValidationError('title', 'Title cannot exceed 500 characters');
        }

        if (!this.content || this.content.trim().length === 0) {
            throw new ValidationError('content', 'Content is required');
        }

        if (!this.createdBy || this.createdBy.trim().length === 0) {
            throw new ValidationError('createdBy', 'CreatedBy is required');
        }

        if (!(this.effectiveDate instanceof Date) || isNaN(this.effectiveDate.getTime())) {
            throw new ValidationError('effectiveDate', 'Effective date must be a valid date');
        }
    }

    /**
     * Activate this policy version
     */
    activate(): void {
        this.isActive = true;
    }

    /**
     * Deactivate this policy version
     */
    deactivate(): void {
        this.isActive = false;
    }

    /**
     * Update metadata (for draft policies)
     */
    updateMetadata(version: string, title: string, effectiveDate: Date): void {
        if (!version || version.trim().length === 0 || version.length > 50) {
            throw new ValidationError('version', 'Version is required and cannot exceed 50 characters');
        }

        if (!title || title.trim().length === 0 || title.length > 500) {
            throw new ValidationError('title', 'Title is required and cannot exceed 500 characters');
        }

        this.version = version;
        this.title = title;
        this.effectiveDate = effectiveDate;
    }

    /**
     * Update content (for draft policies)
     */
    updateContent(content: string): void {
        if (!content || content.trim().length === 0) {
            throw new ValidationError('content', 'Content is required');
        }

        this.content = content;
    }

    // Getters
    getId(): PrivacyPolicyId {
        return this.id;
    }

    getVersion(): string {
        return this.version;
    }

    getTitle(): string {
        return this.title;
    }

    getContent(): string {
        return this.content;
    }

    getEffectiveDate(): Date {
        return new Date(this.effectiveDate);
    }

    getCreatedAt(): Date {
        return new Date(this.createdAt);
    }

    getCreatedBy(): string {
        return this.createdBy;
    }

    getIsActive(): boolean {
        return this.isActive;
    }

    getPreviousVersionId(): string | null {
        return this.previousVersionId;
    }
}
