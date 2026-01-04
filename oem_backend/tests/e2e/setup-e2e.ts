/**
 * Setup for E2E Tests using Real Database
 */
import mongoose from 'mongoose';
import config from '../../src/config';
import logger from '../../src/shared/logger/logger';

// Connect to Real Database
export const connect = async () => {
    try {
        if (mongoose.connection.readyState === 0) {
            await mongoose.connect(config.database.uri, config.database.options);
            logger.info('Connected to Real Database for E2E Tests');
        }
    } catch (error) {
        logger.error('Error connecting to database', error as Error);
        process.exit(1);
    }
};

// Clear all collections
export const clear = async () => {
    if (mongoose.connection.readyState !== 0) {
        const collections = mongoose.connection.collections;
        for (const key in collections) {
            await collections[key].deleteMany({});
        }
    }
};

// Close connection
export const close = async () => {
    if (mongoose.connection.readyState !== 0) {
        await mongoose.disconnect();
        // If we started the server, we might need to close it too, but here we just handle DB
    }
};
