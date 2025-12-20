import { MongoMemoryServer } from 'mongodb-memory-server';

async function start() {
    console.log('🔄 Starting MongoDB Memory Server...');
    try {
        const mongod = await MongoMemoryServer.create();
        const uri = mongod.getUri();

        console.log(`✅ InMemory MongoDB started at: ${uri}`);

        // Override environment variable before loading config
        process.env.MONGODB_URI = uri;

        // Add typical admin credentials if config expects them (though memory server is usually no-auth by default, 
        // connection string structure matters if regexes are used)
        // Our URI is like mongodb://127.0.0.1:port/ so it might fail regex in config if strict.
        // Config regex: startsWith('mongodb://') - this is satisfied.

        // Import the main application entry point to start the Express server
        await import('./app');

    } catch (error) {
        console.error('❌ Failed to start memory server:', error);
        process.exit(1);
    }
}

start();
