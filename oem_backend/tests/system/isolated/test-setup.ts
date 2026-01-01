import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

let mongoServer: MongoMemoryServer;

/**
 * Connect to the in-memory database.
 */
export const connect = async () => {
    // Prevent multiple connections
    if (mongoose.connection.readyState === 1) {
        return;
    }

    mongoServer = await MongoMemoryServer.create();
    const uri = mongoServer.getUri();

    const mongooseOpts = {
        maxPoolSize: 10,
        serverSelectionTimeoutMS: 5000
    };

    await mongoose.connect(uri, mongooseOpts);
};

/**
 * Drop database, close the connection and stop mongod.
 */
export const close = async () => {
    if (mongoose.connection.readyState !== 0) {
        await mongoose.disconnect();
    }
    if (mongoServer) {
        await mongoServer.stop();
    }
};

/**
 * Validates if the connection is ready
 */
export const isConnected = () => {
    return mongoose.connection.readyState === 1;
};

/**
 * Clear the database.
 */
export const clear = async () => {
    if (!mongoose.connection.db) return;

    const collections = await mongoose.connection.db.collections();
    for (const collection of collections) {
        await collection.deleteMany({});
    }
};
