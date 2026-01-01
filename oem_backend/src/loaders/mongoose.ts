import mongoose from 'mongoose';
import config from '../config';
import logger from '../shared/logger/logger';

export default async (): Promise<mongoose.mongo.Db> => {
    try {
        // Check if we are already connected
        if (mongoose.connection.readyState === 1) {
            logger.info('MongoDB already connected');
            const db = mongoose.connection.db;
            if (!db) {
                throw new Error('Database connection established but db is undefined');
            }
            return db;
        }

        logger.info('Connecting to MongoDB...', { uri: config.database.uri.replace(/\/\/.*@/, '//<credentials>@') });

        const connection = await mongoose.connect(config.database.uri, config.database.options);

        logger.info('MongoDB connected successfully');

        const db = connection.connection.db;
        if (!db) {
            throw new Error('Database connection established but db is undefined');
        }

        return db;
    } catch (error) {
        logger.error('Failed to connect to MongoDB', error as Error);
        throw error;
    }
};