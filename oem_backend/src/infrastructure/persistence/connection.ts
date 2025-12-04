import mongoose from 'mongoose';
import logger from '../../shared/logger/logger';
import config from '../../config';

/**
 * MongoDB Connection Manager
 * Handles connection lifecycle with reconnection logic
 */
class MongoDBConnection {
  private isConnected: boolean = false;
  private reconnectAttempts: number = 0;
  private maxReconnectAttempts: number = 10;
  private baseDelay: number = 1000; // 1 second

  /**
   * Connect to MongoDB with exponential backoff retry logic
   */
  async connect(): Promise<void> {
    if (this.isConnected) {
      logger.info('MongoDB already connected');
      return;
    }

    try {
      await mongoose.connect(config.database.uri, {
        serverSelectionTimeoutMS: 5000,
        socketTimeoutMS: 45000,
      });

      this.isConnected = true;
      this.reconnectAttempts = 0;

      logger.info('MongoDB connected successfully', {
        host: mongoose.connection.host,
        database: mongoose.connection.name,
      });

      this.setupEventHandlers();
    } catch (error) {
      logger.error('MongoDB connection failed', error instanceof Error ? error : undefined, {
        attempt: this.reconnectAttempts + 1,
      });

      await this.handleReconnection();
    }
  }

  /**
   * Setup event handlers for connection lifecycle
   */
  private setupEventHandlers(): void {
    mongoose.connection.on('disconnected', () => {
      logger.warn('MongoDB disconnected');
      this.isConnected = false;
      this.handleReconnection();
    });

    mongoose.connection.on('error', (error) => {
      logger.error('MongoDB connection error', error);
      this.isConnected = false;
    });

    mongoose.connection.on('reconnected', () => {
      logger.info('MongoDB reconnected');
      this.isConnected = true;
      this.reconnectAttempts = 0;
    });
  }

  /**
   * Handle reconnection with exponential backoff
   */
  private async handleReconnection(): Promise<void> {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      logger.error('Max reconnection attempts reached. Giving up.', undefined, {
        attempts: this.reconnectAttempts,
      });
      process.exit(1);
    }

    this.reconnectAttempts++;
    const delay = this.calculateBackoffDelay();

    logger.info('Attempting to reconnect to MongoDB', {
      attempt: this.reconnectAttempts,
      maxAttempts: this.maxReconnectAttempts,
      delayMs: delay,
    });

    await this.sleep(delay);
    await this.connect();
  }

  /**
   * Calculate exponential backoff delay
   */
  private calculateBackoffDelay(): number {
    // Exponential backoff: baseDelay * 2^(attempt - 1)
    // With jitter to avoid thundering herd
    const exponentialDelay = this.baseDelay * Math.pow(2, this.reconnectAttempts - 1);
    const jitter = Math.random() * 1000; // Random jitter up to 1 second
    return Math.min(exponentialDelay + jitter, 30000); // Cap at 30 seconds
  }

  /**
   * Sleep utility
   */
  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  /**
   * Disconnect from MongoDB
   */
  async disconnect(): Promise<void> {
    if (!this.isConnected) {
      logger.info('MongoDB already disconnected');
      return;
    }

    try {
      await mongoose.disconnect();
      this.isConnected = false;
      logger.info('MongoDB disconnected successfully');
    } catch (error) {
      logger.error('Error disconnecting from MongoDB', error instanceof Error ? error : undefined);
      throw error;
    }
  }

  /**
   * Get connection status
   */
  getConnectionStatus(): boolean {
    return this.isConnected;
  }

  /**
   * Get mongoose connection instance
   */
  getConnection(): typeof mongoose.connection {
    return mongoose.connection;
  }
}

// Export singleton instance
export const mongoDBConnection = new MongoDBConnection();
