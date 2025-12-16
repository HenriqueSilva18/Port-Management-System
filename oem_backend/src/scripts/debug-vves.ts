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

async function debugVVEs() {
    try {
        console.log(`Connecting to MongoDB...`);
        await mongoose.connect(uri!);
        console.log('✅ Connected');

        console.log('Fetching all Vessel Visit Executions...');
        const docs = await VesselVisitExecutionModel.find({});

        console.log(`Found ${docs.length} records.`);

        docs.forEach(doc => {
            console.log('--------------------------------------------------');
            console.log(`ID: ${doc._id}`);
            console.log(`Vessel ID: ${doc.vesselId}`);
            console.log(`Notification ID: ${doc.notificationId}`); // Explicitly check this field
            console.log('Raw Document:', JSON.stringify(doc.toObject(), null, 2));
        });

        await mongoose.disconnect();
        console.log('Disconnected');
        process.exit(0);
    } catch (error) {
        console.error('❌ Error debugging VVEs:', error);
        process.exit(1);
    }
}

debugVVEs();
