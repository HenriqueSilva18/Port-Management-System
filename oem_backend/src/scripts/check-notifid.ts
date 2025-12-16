import 'reflect-metadata';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { VesselVisitExecutionModel } from '../infrastructure/persistence/mongoose/schemas/VesselVisitExecutionSchema';

dotenv.config();

async function checkNotificationId() {
    await mongoose.connect(process.env.MONGODB_URI!);
    const docs = await VesselVisitExecutionModel.find({});
    console.log('Total VVEs:', docs.length);
    docs.forEach(doc => {
        console.log(`VVE: ${doc._id} | notificationId: ${doc.notificationId || 'UNDEFINED/EMPTY'}`);
    });
    await mongoose.disconnect();
}

checkNotificationId().catch(console.error);
