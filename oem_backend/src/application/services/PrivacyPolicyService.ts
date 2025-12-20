/**
 * Privacy Policy Service
 * Application layer service for managing privacy policies
 * Orchestrates use cases and coordinates between domain and infrastructure
 */

import { IPrivacyPolicyRepository } from '../../domain/repositories/IPrivacyPolicyRepository';
import { PrivacyPolicy } from '../../domain/entities/PrivacyPolicy';
import { PolicyAcceptance } from '../../domain/entities/PolicyAcceptance';
import { PrivacyPolicyId } from '../../domain/value-objects/PrivacyPolicyId';
import {
    PrivacyPolicyDTO,
    CreatePolicyDTO,
    UserPolicyAcceptanceDTO,
    PolicyAcceptanceStatusDTO
} from '../dtos/PrivacyPolicyDTO';
import { PrivacyPolicyMapper } from '../mappers/PrivacyPolicyMapper';
import { NotFoundError, ValidationError } from '../../shared/errors';
import { Logger } from '../../shared/logger/logger';
import { v4 as uuidv4 } from 'uuid';

export class PrivacyPolicyService {
    constructor(
        private readonly policyRepo: IPrivacyPolicyRepository,
        private readonly logger: Logger
    ) { }

    /**
     * Get the currently active privacy policy (Public)
     */
    async getCurrentPolicy(): Promise<PrivacyPolicyDTO | null> {
        this.logger.info('Getting current privacy policy');

        const policy = await this.policyRepo.findActivePolicy();

        if (!policy) {
            return null;
        }

        return PrivacyPolicyMapper.toDTO(policy);
    }

    /**
     * Get all privacy policy versions (Public)
     */
    async getPolicyHistory(): Promise<PrivacyPolicyDTO[]> {
        this.logger.info('Getting privacy policy history');

        const policies = await this.policyRepo.findPolicyHistory();
        return PrivacyPolicyMapper.toDTOArray(policies);
    }

    /**
     * Check if user needs to accept the latest policy (Authenticated)
     */
    async getAcceptanceStatus(userId: string): Promise<PolicyAcceptanceStatusDTO> {
        this.logger.info(`Checking acceptance status for user ${userId}`);

        const currentPolicy = await this.policyRepo.findActivePolicy();

        if (!currentPolicy) {
            return {
                needsAcceptance: false,
                currentPolicy: null,
                hasAccepted: false
            };
        }

        const acceptance = await this.policyRepo.findAcceptance(userId, currentPolicy.getId());
        const hasAccepted = acceptance !== null;

        return {
            needsAcceptance: !hasAccepted,
            currentPolicy: PrivacyPolicyMapper.toDTO(currentPolicy),
            hasAccepted
        };
    }

    /**
     * Accept the current privacy policy (Authenticated)
     */
    async acceptPolicy(
        userId: string,
        policyId: string,
        ipAddress: string
    ): Promise<UserPolicyAcceptanceDTO> {
        this.logger.info(`User ${userId} accepting policy ${policyId}`);

        // Validate policy ID format
        if (!PrivacyPolicyId.isValid(policyId)) {
            throw new ValidationError('policyVersionId', 'Invalid policy version ID format');
        }

        const policyIdVO = new PrivacyPolicyId(policyId);

        // Check if policy exists
        const policy = await this.policyRepo.findById(policyIdVO);
        if (!policy) {
            throw new NotFoundError('PrivacyPolicy', policyId);
        }

        // Check if policy is active
        if (!policy.getIsActive()) {
            throw new ValidationError('policyVersionId', 'Cannot accept an inactive policy');
        }

        // Check if already accepted
        const existingAcceptance = await this.policyRepo.findAcceptance(userId, policyIdVO);
        if (existingAcceptance) {
            throw new ValidationError('acceptance', 'User has already accepted this policy version');
        }

        // Create acceptance record
        const acceptance = new PolicyAcceptance({
            id: uuidv4(),
            userId,
            policyVersionId: policyId,
            ipAddress
        });

        const savedAcceptance = await this.policyRepo.saveAcceptance(acceptance);

        this.logger.info(`Policy acceptance recorded for user ${userId}`);

        return PrivacyPolicyMapper.acceptanceToDTO(savedAcceptance);
    }

    /**
     * Create a new privacy policy version (Admin)
     */
    async createPolicy(dto: CreatePolicyDTO, adminId: string): Promise<PrivacyPolicyDTO> {
        this.logger.info(`Admin ${adminId} creating new privacy policy version ${dto.version}`);

        // Get current active policy for previousVersionId
        const currentPolicy = await this.policyRepo.findActivePolicy();
        const previousVersionId = currentPolicy ? currentPolicy.getId().getValue() : null;

        // Generate new policy ID
        const totalPolicies = await this.policyRepo.count();
        const newId = PrivacyPolicyId.create(totalPolicies + 1);

        // Deactivate all existing policies
        await this.policyRepo.deactivateAllPolicies();

        // Create new policy
        const policy = new PrivacyPolicy({
            id: newId,
            version: dto.version,
            title: dto.title,
            content: dto.content,
            effectiveDate: new Date(dto.effectiveDate),
            createdBy: adminId,
            isActive: true,
            previousVersionId
        });

        const savedPolicy = await this.policyRepo.save(policy);

        this.logger.info(`Privacy policy ${newId.getValue()} created and activated`);

        return PrivacyPolicyMapper.toDTO(savedPolicy);
    }

    /**
     * Get acceptance count for a policy version (Admin)
     */
    async getAcceptanceCount(policyId: string): Promise<number> {
        this.logger.info(`Getting acceptance count for policy ${policyId}`);

        // Validate policy ID format
        if (!PrivacyPolicyId.isValid(policyId)) {
            throw new ValidationError('policyVersionId', 'Invalid policy version ID format');
        }

        const policyIdVO = new PrivacyPolicyId(policyId);

        // Check if policy exists
        const exists = await this.policyRepo.exists(policyIdVO);
        if (!exists) {
            throw new NotFoundError('PrivacyPolicy', policyId);
        }

        return this.policyRepo.countAcceptances(policyIdVO);
    }
}
