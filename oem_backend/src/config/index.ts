import env from './env';

/**
 * Centralized configuration module
 * All configuration should be accessed through this module
 */
const config = {
  // Server Configuration
  server: {
    port: env.PORT,
    nodeEnv: env.NODE_ENV,
    isProduction: env.isProduction(),
    isDevelopment: env.isDevelopment(),
    isTest: env.isTest(),
  },

  // Database Configuration
  database: {
    uri: env.MONGODB_URI,
    options: {
      // Mongoose connection options
      maxPoolSize: 10,
      minPoolSize: 2,
      socketTimeoutMS: 45000,
      serverSelectionTimeoutMS: 5000,
      family: 4, // Use IPv4, skip trying IPv6
    },
  },

  // Authentication Configuration
  auth: {
    jwtSecret: env.JWT_SECRET,
    iamIssuer: env.IAM_ISSUER,
    iamJwksUri: env.IAM_JWKS_URI,
    tokenExpiresIn: '24h',
    keycloak: {
      authority: env.KEYCLOAK_AUTHORITY,
      clientId: env.KEYCLOAK_CLIENT_ID,
      scope: env.KEYCLOAK_SCOPE,
    },
  },

  // Logging Configuration
  logging: {
    level: env.LOG_LEVEL,
    format: env.isProduction() ? 'json' : 'simple',
    colorize: !env.isProduction(),
  },

  // API Configuration
  api: {
    prefix: '/api',
    version: 'v1',
    corsOrigins: env.isDevelopment()
      ? ['http://localhost:3000', 'http://localhost:4200']
      : [], // Configure production origins as needed
  },

  // External Services Configuration
  externalServices: {
    masterDataApiUrl: env.MASTER_DATA_API_URL,
    masterDataApiUrlProd: env.MASTER_DATA_API_URL_PROD,
    vvnApiUrl: env.VVN_API_URL,
    oemApiUrl: env.OEM_API_URL,
  },

  // Pagination defaults
  pagination: {
    defaultLimit: 10,
    maxLimit: 100,
  },
};

export default config;