/**
 * Privacy Policy Repository
 * MongoDB implementation of IPrivacyPolicyRepository
 */

import { IPrivacyPolicyRepository } from '../../../../domain/repositories/IPrivacyPolicyRepository';
import { PrivacyPolicy } from '../../../../domain/entities/PrivacyPolicy';
import { PolicyAcceptance } from '../../../../domain/entities/PolicyAcceptance';
import { PrivacyPolicyId } from '../../../../domain/value-objects/PrivacyPolicyId';
import { PrivacyPolicyModel, IPrivacyPolicyDocument } from '../schemas/PrivacyPolicySchema';
import { PolicyAcceptanceModel, IPolicyAcceptanceDocument } from '../schemas/PolicyAcceptanceSchema';
import { NotFoundError } from '../../../../shared/errors';

export class PrivacyPolicyRepository implements IPrivacyPolicyRepository {
    /**
     * Save a new privacy policy
     */
    async save(policy: PrivacyPolicy): Promise<PrivacyPolicy> {
        const doc = new PrivacyPolicyModel({
            _id: policy.getId().getValue(),
            version: policy.getVersion(),
            title: policy.getTitle(),
            content: policy.getContent(),
            effectiveDate: policy.getEffectiveDate(),
            createdBy: policy.getCreatedBy(),
            isActive: policy.getIsActive(),
            previousVersionId: policy.getPreviousVersionId()
        });

        await doc.save();
        return this.toDomain(doc);
    }

    /**
     * Find privacy policy by ID
     */
    async findById(id: PrivacyPolicyId): Promise<PrivacyPolicy | null> {
        const doc = await PrivacyPolicyModel.findById(id.getValue()).exec();
        return doc ? this.toDomain(doc) : null;
    }

    /**
     * Get the currently active privacy policy
     */
    async findActivePolicy(): Promise<PrivacyPolicy | null> {
        const doc = await PrivacyPolicyModel.findOne({ isActive: true }).exec();
        return doc ? this.toDomain(doc) : null;
    }

    /**
     * Get all privacy policy versions ordered by creation date (newest first)
     */
    async findPolicyHistory(): Promise<PrivacyPolicy[]> {
        const docs = await PrivacyPolicyModel.find()
            .sort({ createdAt: -1 })
            .exec();
        return docs.map(doc => this.toDomain(doc));
    }

    /**
     * Update an existing privacy policy
     */
    async update(policy: PrivacyPolicy): Promise<PrivacyPolicy> {
        const doc = await PrivacyPolicyModel.findByIdAndUpdate(
            policy.getId().getValue(),
            {
                version: policy.getVersion(),
                title: policy.getTitle(),
                content: policy.getContent(),
                effectiveDate: policy.getEffectiveDate(),
                isActive: policy.getIsActive(),
                previousVersionId: policy.getPreviousVersionId()
            },
            { new: true }
        ).exec();

        if (!doc) {
            throw new NotFoundError('PrivacyPolicy', policy.getId().getValue());
        }

        return this.toDomain(doc);
    }

    /**
     * Deactivate all active policies
     */
    async deactivateAllPolicies(): Promise<void> {
        await PrivacyPolicyModel.updateMany(
            { isActive: true },
            { isActive: false }
        ).exec();
    }

    /**
     * Check if a policy exists by ID
     */
    async exists(id: PrivacyPolicyId): Promise<boolean> {
        const count = await PrivacyPolicyModel.countDocuments({
            _id: id.getValue()
        }).exec();
        return count > 0;
    }

    /**
     * Count total policies
     */
    async count(): Promise<number> {
        return PrivacyPolicyModel.countDocuments().exec();
    }

    // Policy Acceptance methods

    /**
     * Save a policy acceptance record
     */
    async saveAcceptance(acceptance: PolicyAcceptance): Promise<PolicyAcceptance> {
        const doc = new PolicyAcceptanceModel({
            _id: acceptance.getId(),
            userId: acceptance.getUserId(),
            policyVersionId: acceptance.getPolicyVersionId(),
            acceptedAt: acceptance.getAcceptedAt(),
            ipAddress: acceptance.getIpAddress()
        });

        await doc.save();
        return this.acceptanceToDomain(doc);
    }

    /**
     * Find acceptance by user and policy
     */
    async findAcceptance(userId: string, policyId: PrivacyPolicyId): Promise<PolicyAcceptance | null> {
        const doc = await PolicyAcceptanceModel.findOne({
            userId,
            policyVersionId: policyId.getValue()
        }).exec();

        return doc ? this.acceptanceToDomain(doc) : null;
    }

    /**
     * Find the latest acceptance by user
     */
    async findLatestAcceptanceByUser(userId: string): Promise<PolicyAcceptance | null> {
        const doc = await PolicyAcceptanceModel.findOne({ userId })
            .sort({ acceptedAt: -1 })
            .exec();

        return doc ? this.acceptanceToDomain(doc) : null;
    }

    /**
     * Count acceptances for a policy
     */
    async countAcceptances(policyId: PrivacyPolicyId): Promise<number> {
        return PolicyAcceptanceModel.countDocuments({
            policyVersionId: policyId.getValue()
        }).exec();
    }

    /**
     * Find all acceptances by user
     */
    async findUserAcceptances(userId: string): Promise<PolicyAcceptance[]> {
        const docs = await PolicyAcceptanceModel.find({ userId }).sort({ acceptedAt: -1 }).exec();
        return docs.map(doc => this.acceptanceToDomain(doc));
    }

    /**
     * Convert MongoDB document to domain entity
     */
    private toDomain(doc: IPrivacyPolicyDocument): PrivacyPolicy {
        return new PrivacyPolicy({
            id: new PrivacyPolicyId(doc._id),
            version: doc.version,
            title: doc.title,
            content: doc.content,
            effectiveDate: doc.effectiveDate,
            createdBy: doc.createdBy,
            isActive: doc.isActive,
            previousVersionId: doc.previousVersionId,
            createdAt: doc.createdAt
        });
    }

    /**
     * Convert MongoDB document to PolicyAcceptance domain entity
     */
    private acceptanceToDomain(doc: IPolicyAcceptanceDocument): PolicyAcceptance {
        return new PolicyAcceptance({
            id: doc._id,
            userId: doc.userId,
            policyVersionId: doc.policyVersionId,
            acceptedAt: doc.acceptedAt,
            ipAddress: doc.ipAddress
        });
    }
}
