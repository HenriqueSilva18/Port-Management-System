import 'reflect-metadata';
import express from 'express';
import config from './config';
import loaders from './loaders';
import logger from './shared/logger/logger';

export async function startServer() {
    const app = express();

    try {
        // Load all loaders (Database, Express config, Dependency Injection)
        await loaders({ expressApp: app });

        // Start the server
        const server = app.listen(config.server.port, () => {
            logger.info(`
      ################################################
      🛡️  OEM Server listening on port: ${config.server.port} 🛡️
      🌍  Environment: ${config.server.nodeEnv}
      ################################################
            `);
        }).on('error', (err) => {
            logger.error('Error starting server', err);
            process.exit(1);
        });

        return { app, server };
    } catch (error) {
        logger.error('Failed to start server', error as Error);
        process.exit(1);
    }
}

// Only start the server if this file is run directly
if (require.main === module) {
    startServer();
}