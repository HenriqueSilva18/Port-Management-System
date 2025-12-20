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

async function testNotificationId() {
    try {
        console.log('Connecting to MongoDB...');
        await mongoose.connect(uri!);
        console.log('✅ Connected\n');

        // Create a test VVE with notificationId
        console.log('Creating test VVE with notificationId...');
        const testVVE = await VesselVisitExecutionModel.create({
            _id: 'TEST_VVE_001',
            vesselId: 'TEST_VESSEL',
            notificationId: 'TEST_NOTIFICATION_123',  // Explicitly set this
            actualArrival: new Date(),
            status: 'IN_PROGRESS',
            executedOperations: []
        });

        console.log('✅ Created test VVE\n');

        // Fetch it back
        console.log('Fetching test VVE back...');
        const fetched = await VesselVisitExecutionModel.findById('TEST_VVE_001');

        if (!fetched) {
            console.error('❌ Could not fetch test VVE');
            await mongoose.disconnect();
            process.exit(1);
        }

        console.log('✅ Fetched test VVE\n');
        console.log('=== VERIFICATION ===');
        console.log('ID:', fetched._id);
        console.log('Vessel ID:', fetched.vesselId);
        console.log('Notification ID:', fetched.notificationId);
        console.log('Has notificationId field:', 'notificationId' in fetched.toObject());
        console.log('\n=== RAW DOCUMENT ===');
        console.log(JSON.stringify(fetched.toObject(), null, 2));

        // Clean up
        console.log('\nCleaning up test data...');
        await VesselVisitExecutionModel.deleteOne({ _id: 'TEST_VVE_001' });
        console.log('✅ Cleaned up');

        await mongoose.disconnect();
        console.log('\n✅ Test completed successfully');
        process.exit(0);
    } catch (error) {
        console.error('❌ Error:', error);
        await mongoose.disconnect();
        process.exit(1);
    }
}

testNotificationId();
