import expressLoader from './express';
import mongooseLoader from './mongoose';
import { PrivacyPolicySeeder } from '../../seed_privacy_policy_logic'; // Refactored to logic file

export default async ({ expressApp }: { expressApp: any }) => {
    // 1. Ligar ao Mongo
    await mongooseLoader();
    console.log('✌️  DB loaded and connected!');

    // 2. Auto-seed Privacy Policy
    try {
        await PrivacyPolicySeeder.seed();
        console.log('✌️  Privacy Policy checked/updated');
    } catch (err) {
        console.error('⚠️  Privacy Policy seeding failed:', err);
    }

    // 3. Carregar configurações do Express (Cors, BodyParser, Rotas)
    await expressLoader({ app: expressApp });
    console.log('✌️  Express loaded');
};