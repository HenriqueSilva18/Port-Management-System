import mongoose from 'mongoose';
import { Db } from 'mongodb';
import config from '../config';
import logger from '../shared/logger/logger';

export default async (): Promise<Db> => {
    try {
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