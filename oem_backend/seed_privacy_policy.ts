import 'reflect-metadata';
import mongoose from 'mongoose';
import config from './src/config';
import { PrivacyPolicySeeder } from './seed_privacy_policy_logic';

async function runStandaloneSeed() {
  console.log('Connecting to database...');
  await mongoose.connect(config.database.uri || 'mongodb://localhost:27017/master_db');
  console.log('Connected.');

  await PrivacyPolicySeeder.seed();
  console.log('Privacy Policy seeding complete.');

  await mongoose.disconnect();
}

runStandaloneSeed().catch(err => {
  console.error('Error seeding policy:', err);
  process.exit(1);
});
