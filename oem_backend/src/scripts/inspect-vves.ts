import 'reflect-metadata';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { VesselVisitExecutionModel } from '../infrastructure/persistence/mongoose/schemas/VesselVisitExecutionSchema';

dotenv.config();

const uri = process.env.MONGODB_URI;

if (!uri) {
    console.error('❌ MONGODB_URI not found');
    process.exit(1);
}

async function inspectVVEs() {
    try {
        await mongoose.connect(uri!);
        console.log('✅ Connected\n');

        const docs = await VesselVisitExecutionModel.find({}).sort({ createdAt: -1 });

        console.log(`=== Found ${docs.length} VVE records ===\n`);

        for (const doc of docs) {
            const obj = doc.toObject();
            console.log('─'.repeat(60));
            console.log(`VVE ID: ${obj._id}`);
            console.log(`Vessel ID: ${obj.vesselId}`);
            console.log(`Notification ID: ${obj.notificationId}`);
            console.log(`Has notificationId field: ${'notificationId' in obj}`);
            console.log(`Created At: ${obj.createdAt}`);
            console.log('\nFull document:');
            console.log(JSON.stringify(obj, null, 2));
            console.log();
        }

        await mongoose.disconnect();
        process.exit(0);
    } catch (error) {
        console.error('❌ Error:', error);
        await mongoose.disconnect();
        process.exit(1);
    }
}

inspectVVEs();
