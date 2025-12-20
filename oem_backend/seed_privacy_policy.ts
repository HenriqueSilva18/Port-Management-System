import 'reflect-metadata';
import mongoose from 'mongoose';
import { PrivacyPolicy } from './src/domain/entities/PrivacyPolicy';
import { PrivacyPolicyRepository } from './src/infrastructure/persistence/mongoose/repositories/PrivacyPolicyRepository';
import { PrivacyPolicyId } from './src/domain/value-objects/PrivacyPolicyId';
import config from './src/config';

async function seedPrivacyPolicy() {
    console.log('Connecting to database...');
    await mongoose.connect(config.database.uri || 'mongodb://localhost:27017/master_db');
    console.log('Connected.');

    const repo = new PrivacyPolicyRepository();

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
    <p>Under GDPR, you have the right to:</p>
    <ul>
      <li><strong>Access:</strong> Request a copy of your personal data.</li>
      <li><strong>Rectification:</strong> Request correction of inaccurate data.</li>
      <li><strong>Erasure:</strong> Request deletion of data ("Right to be Forgotten"), subject to legal retention obligations.</li>
      <li><strong>Restriction:</strong> Request restriction of processing.</li>
      <li><strong>Objection:</strong> Object to processing based on legitimate interests.</li>
    </ul>
    <p>To exercise these rights, please contact our Data Protection Officer at: dpo@piraeus-port.gr</p>

    <h2>5. Updates to this Policy</h2>
    <p>We may update this policy to reflect changes in our practices or legal requirements. The latest version will always be available in this section.</p>
  `;

    // Check if policy exists
    const existing = await repo.findById(new PrivacyPolicyId('PP0000001'));

    if (existing) {
        console.log('Policy PP0000001 exists. Updating content...');
        // We recreate the entity with new content to force update
        const updatedPolicy = new PrivacyPolicy({
            id: existing.getId(),
            version: existing.getVersion(),
            title: existing.getTitle(),
            content: content, // The new content
            effectiveDate: existing.getEffectiveDate(),
            createdBy: existing.getCreatedBy(),
            isActive: true,
            createdAt: existing.getCreatedAt()
        });
        await repo.update(updatedPolicy);
        console.log('Privacy Policy updated successfully.');
    } else {
        const policy = new PrivacyPolicy({
            id: new PrivacyPolicyId('PP0000001'),
            version: '1.0',
            title: 'Privacy Policy - General Data Protection Regulation (GDPR)',
            content: content,
            effectiveDate: new Date(),
            createdBy: 'SYSTEM_SEED',
            isActive: true,
            createdAt: new Date()
        });
        await repo.save(policy);
        console.log('Privacy Policy seeded successfully (Version 1.0).');
    }

    await mongoose.disconnect();
}

seedPrivacyPolicy().catch(err => {
    console.error('Error seeding policy:', err);
    process.exit(1);
});
