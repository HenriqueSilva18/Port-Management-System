import 'reflect-metadata';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { VesselVisitExecutionModel } from '../infrastructure/persistence/mongoose/schemas/VesselVisitExecutionSchema';

// Load env vars
dotenv.config();

const uri = process.env.MONGODB_URI;

if (!uri) {
    console.error('❌ MONGODB_URI not found in environment variables');
    process.exit(1);
}

async function clearVVEs() {
    try {
        console.log(`Connecting to MongoDB...`);
        await mongoose.connect(uri!);
        console.log('✅ Connected');

        console.log('Deleting all Vessel Visit Executions...');
        const result = await VesselVisitExecutionModel.deleteMany({});

        console.log(`✅ Deleted ${result.deletedCount} records.`);

        await mongoose.disconnect();
        console.log('Disconnected');
        process.exit(0);
    } catch (error) {
        console.error('❌ Error clearing VVEs:', error);
        process.exit(1);
    }
}

clearVVEs();
