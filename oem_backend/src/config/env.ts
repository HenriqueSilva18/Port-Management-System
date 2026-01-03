import dotenv from 'dotenv';

// Load environment variables from .env file
const envFound = dotenv.config();

// Only throw if .env is missing AND we're not in a CI/test environment with pre-set variables
if (envFound.error && !process.env.MONGODB_URI) {
  throw new Error("⚠️  Couldn't find .env file  ⚠️");
}

/**
 * Environment variable loader with validation
 */
class EnvironmentConfig {
  private static instance: EnvironmentConfig;

  // Server Configuration
  public readonly PORT: number;
  public readonly NODE_ENV: string;

  // Database Configuration
  public readonly MONGODB_URI: string;

  // Authentication Configuration
  public readonly JWT_SECRET: string;
  public readonly IAM_ISSUER: string;
  public readonly IAM_JWKS_URI: string;

  // Keycloak Configuration
  public readonly KEYCLOAK_AUTHORITY: string;
  public readonly KEYCLOAK_CLIENT_ID: string;
  public readonly KEYCLOAK_SCOPE: string;

  // Logging Configuration
  public readonly LOG_LEVEL: string;

  // Optional External Services
  public readonly MASTER_DATA_API_URL?: string;
  public readonly MASTER_DATA_API_URL_PROD?: string;
  public readonly VVN_API_URL?: string;
  public readonly OEM_API_URL?: string;

  private constructor() {
    // Load and validate required environment variables
    this.PORT = this.getNumberEnv('PORT', 3000);
    this.NODE_ENV = this.getStringEnv('NODE_ENV', 'development');

    // Required variables
    this.MONGODB_URI = this.getRequiredStringEnv('MONGODB_URI');
    this.JWT_SECRET = this.getRequiredStringEnv('JWT_SECRET');
    this.IAM_ISSUER = this.getRequiredStringEnv('IAM_ISSUER');
    this.IAM_JWKS_URI = this.getRequiredStringEnv('IAM_JWKS_URI');

    // Keycloak
    this.KEYCLOAK_AUTHORITY = this.getRequiredStringEnv('KEYCLOAK_AUTHORITY');
    this.KEYCLOAK_CLIENT_ID = this.getRequiredStringEnv('KEYCLOAK_CLIENT_ID');
    this.KEYCLOAK_SCOPE = this.getStringEnv('KEYCLOAK_SCOPE', 'openid profile email roles');

    // Logging
    this.LOG_LEVEL = this.getStringEnv('LOG_LEVEL', 'info');

    // Optional
    this.MASTER_DATA_API_URL = process.env.MASTER_DATA_API_URL;
    this.MASTER_DATA_API_URL_PROD = process.env.MASTER_DATA_API_URL_PROD;
    this.VVN_API_URL = process.env.VVN_API_URL;
    this.OEM_API_URL = process.env.OEM_API_URL;

    // Validate configuration
    this.validate();
  }

  /**
   * Get singleton instance
   */
  public static getInstance(): EnvironmentConfig {
    if (!EnvironmentConfig.instance) {
      EnvironmentConfig.instance = new EnvironmentConfig();
    }
    return EnvironmentConfig.instance;
  }

  /**
   * Get required string environment variable
   */
  private getRequiredStringEnv(key: string): string {
    const value = process.env[key];
    if (!value) {
      throw new Error(`⚠️  Missing required environment variable: ${key}  ⚠️`);
    }
    return value;
  }

  /**
   * Get optional string environment variable with default
   */
  private getStringEnv(key: string, defaultValue: string): string {
    return process.env[key] || defaultValue;
  }

  /**
   * Get number environment variable with default
   */
  private getNumberEnv(key: string, defaultValue: number): number {
    const value = process.env[key];
    if (!value) {
      return defaultValue;
    }
    const parsed = parseInt(value, 10);
    if (isNaN(parsed)) {
      throw new Error(`⚠️  Environment variable ${key} must be a number  ⚠️`);
    }
    return parsed;
  }

  /**
   * Validate configuration
   */
  private validate(): void {
    // Validate PORT range
    if (this.PORT < 1 || this.PORT > 65535) {
      throw new Error('⚠️  PORT must be between 1 and 65535  ⚠️');
    }

    // Validate NODE_ENV
    const validEnvironments = ['development', 'production', 'test'];
    if (!validEnvironments.includes(this.NODE_ENV)) {
      throw new Error(
        `⚠️  NODE_ENV must be one of: ${validEnvironments.join(', ')}  ⚠️`
      );
    }

    // Validate LOG_LEVEL
    const validLogLevels = ['error', 'warn', 'info', 'debug'];
    if (!validLogLevels.includes(this.LOG_LEVEL)) {
      throw new Error(
        `⚠️  LOG_LEVEL must be one of: ${validLogLevels.join(', ')}  ⚠️`
      );
    }

    // Validate MONGODB_URI format
    if (!this.MONGODB_URI.startsWith('mongodb://') && !this.MONGODB_URI.startsWith('mongodb+srv://')) {
      throw new Error('⚠️  MONGODB_URI must start with mongodb:// or mongodb+srv://  ⚠️');
    }

    // Validate JWT_SECRET length (should be at least 32 characters for security)
    if (this.JWT_SECRET.length < 32 && this.NODE_ENV === 'production') {
      console.warn('⚠️  WARNING: JWT_SECRET should be at least 32 characters in production  ⚠️');
    }
  }

  /**
   * Check if running in production
   */
  public isProduction(): boolean {
    return this.NODE_ENV === 'production';
  }

  /**
   * Check if running in development
   */
  public isDevelopment(): boolean {
    return this.NODE_ENV === 'development';
  }

  /**
   * Check if running in test
   */
  public isTest(): boolean {
    return this.NODE_ENV === 'test';
  }
}

export default EnvironmentConfig.getInstance();
