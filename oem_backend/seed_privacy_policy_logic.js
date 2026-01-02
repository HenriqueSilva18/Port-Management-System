"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PrivacyPolicySeeder = void 0;
require("reflect-metadata");
const PrivacyPolicy_1 = require("./src/domain/entities/PrivacyPolicy");
const PrivacyPolicyRepository_1 = require("./src/infrastructure/persistence/mongoose/repositories/PrivacyPolicyRepository");
const PrivacyPolicyId_1 = require("./src/domain/value-objects/PrivacyPolicyId");
class PrivacyPolicySeeder {
    static async seed() {
        const repo = new PrivacyPolicyRepository_1.PrivacyPolicyRepository();
        const content = `
    <h2>1. Introduction</h2>
    <p>This Privacy Policy explains how Piraeus Port Authority ("we", "us", "our") collects, uses, and protects your personal data in compliance with the General Data Protection Regulation (GDPR) (EU) 2016/679.</p>

    <h2>2. Data Collection and Purpose</h2>
    <p>We collect personal data to ensure the efficient operation of port logistics, security, and administration. The types of data include:</p>
    <ul>
      <li><strong>User Account Data:</strong> Name, email address, role, and login credentials for system access and audit logs.</li>
      <li><strong>Operational Data:</strong> Activity logs, task assignments, and performance metrics for logistics planning.</li>
    </ul>

    <h3>Subsection: Non-User Personal Data (Vessel Crew)</h3>
    <p>In the context of vessel operations, we process personal data of vessel crew members ("Data Subjects") who are not direct users of the system.</p>
    <ul>
      <li><strong>Data Sources:</strong> Data is obtained from Shipping Agents, Vessel Captains, or via Vessel Visit Notifications (VVNs) and Manifests.</li>
      <li><strong>Data Types:</strong> Name, rank, nationality, and identification numbers required for security clearance and port entry.</li>
      <li><strong>Legal Basis:</strong> Processing is necessary for compliance with legal obligations (port security regulations) and legitimate interests (operational coordination).</li>
    </ul>

    <h2>3. Data Retention</h2>
    <p>We retain personal data only as long as necessary:</p>
    <ul>
      <li><strong>User Data:</strong> Retained for the duration of the employment/contract plus 5 years for audit purposes.</li>
      <li><strong>Crew Data:</strong> Retained for 1 year after the vessel's departure, unless required longer for legal proceedings.</li>
    </ul>

    <h2>4. Your Rights</h2>
    <p>Under GDPR, you have the right to request access, rectification, or erasure of your personal data. The procedure depends on your interaction with our system:</p>
    
    <h3>4.1. Registered System Users</h3>
    <p>Registered users can exercise their rights directly through the "My Data" section in their user profile within the application. This includes downloading a copy of their data or submitting rectification and deletion requests.</p>
    
    <h3>4.2. Non-System Users (e.g., Vessel Crew)</h3>
    <p>Data subjects who are not registered system users (such as vessel crew members whose data is processed via VVNs) can exercise their rights by contacting our Data Protection Officer (DPO). Please include your full name, vessel name, and the specific right you wish to exercise.</p>
    
    <h3>4.3. Contact Information</h3>
    <p>To exercise any of your rights or for any privacy-related inquiries, please contact our Data Protection Officer at: <strong>dpo@piraeus-port.gr</strong></p>

    <h2>5. Updates to this Policy</h2>
    <p>We may update this policy to reflect changes in our practices or legal requirements. The latest version will always be available in this section.</p>
  `;
        // Check if policy exists
        const existing = await repo.findById(new PrivacyPolicyId_1.PrivacyPolicyId('PP0000001'));
        if (existing) {
            // Check if content matches (to avoid unnecessary updates)
            if (existing.getContent() === content) {
                return;
            }
            const updatedPolicy = new PrivacyPolicy_1.PrivacyPolicy({
                id: existing.getId(),
                version: existing.getVersion(),
                title: existing.getTitle(),
                content: content,
                effectiveDate: existing.getEffectiveDate(),
                createdBy: existing.getCreatedBy(),
                isActive: true,
                createdAt: existing.getCreatedAt()
            });
            await repo.update(updatedPolicy);
        }
        else {
            const policy = new PrivacyPolicy_1.PrivacyPolicy({
                id: new PrivacyPolicyId_1.PrivacyPolicyId('PP0000001'),
                version: '1.0',
                title: 'Privacy Policy - General Data Protection Regulation (GDPR)',
                content: content,
                effectiveDate: new Date(),
                createdBy: 'SYSTEM_SEED',
                isActive: true,
                createdAt: new Date()
            });
            await repo.save(policy);
        }
    }
}
exports.PrivacyPolicySeeder = PrivacyPolicySeeder;
