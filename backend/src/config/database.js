const mongoose = require('mongoose');

const MAX_RETRIES = 5;
const RETRY_DELAY_MS = 5000;

let isConnected = false;
let connectionRetries = 0;
let mongoServer = null; // For in-memory MongoDB

/**
 * Connect to MongoDB with retry logic
 * Design Decision: Connection pooling and retry logic for resilience
 * Rationale: Ensures database availability during transient failures
 * 
 * In development mode with USE_MEMORY_DB=true, uses mongodb-memory-server
 */
const connectDatabase = async () => {
  if (isConnected) {
    console.log('Using existing database connection');
    return;
  }

  let mongoUri = process.env.MONGODB_URI;
  
  // Use in-memory MongoDB for development if configured or if connection fails
  const useMemoryDb = process.env.USE_MEMORY_DB === 'true' || process.env.NODE_ENV === 'development';
  
  if (!mongoUri && !useMemoryDb) {
    throw new Error('MONGODB_URI environment variable is not set');
  }

  const options = {
    maxPoolSize: 10,
    minPoolSize: 2,
    serverSelectionTimeoutMS: 5000,
    socketTimeoutMS: 45000
  };

  while (connectionRetries < MAX_RETRIES) {
    try {
      await mongoose.connect(mongoUri, options);
      isConnected = true;
      connectionRetries = 0;
      
      // Set up connection event handlers
      mongoose.connection.on('error', (err) => {
        console.error('MongoDB connection error:', err.message);
        isConnected = false;
      });

      mongoose.connection.on('disconnected', () => {
        console.warn('MongoDB disconnected. Attempting to reconnect...');
        isConnected = false;
      });

      mongoose.connection.on('reconnected', () => {
        console.log('MongoDB reconnected');
        isConnected = true;
      });

      return;
    } catch (error) {
      connectionRetries++;
      console.error(
        `MongoDB connection attempt ${connectionRetries}/${MAX_RETRIES} failed:`,
        error.message
      );

      // In development, try to use in-memory MongoDB as fallback
      if (useMemoryDb && connectionRetries === 1) {
        try {
          console.log('Attempting to use in-memory MongoDB...');
          const { MongoMemoryServer } = require('mongodb-memory-server');
          mongoServer = await MongoMemoryServer.create();
          mongoUri = mongoServer.getUri();
          console.log('✓ In-memory MongoDB started');
          connectionRetries = 0; // Reset retries for memory server
          continue;
        } catch (memError) {
          console.warn('Could not start in-memory MongoDB:', memError.message);
        }
      }

      if (connectionRetries >= MAX_RETRIES) {
        throw new Error(`Failed to connect to MongoDB after ${MAX_RETRIES} attempts`);
      }

      // Wait before retrying
      await new Promise(resolve => setTimeout(resolve, RETRY_DELAY_MS));
    }
  }
};

/**
 * Disconnect from MongoDB
 */
const disconnectDatabase = async () => {
  if (!isConnected) {
    return;
  }

  try {
    await mongoose.disconnect();
    isConnected = false;
    console.log('MongoDB disconnected');
  } catch (error) {
    console.error('Error disconnecting from MongoDB:', error.message);
    throw error;
  }
};

/**
 * Check database connection health
 * @returns {Object} Health status object
 */
const checkDatabaseHealth = async () => {
  try {
    if (!isConnected || mongoose.connection.readyState !== 1) {
      return {
        status: 'unhealthy',
        message: 'Database not connected',
        readyState: mongoose.connection.readyState
      };
    }

    // Ping the database
    await mongoose.connection.db.admin().ping();
    
    return {
      status: 'healthy',
      message: 'Database connection is active',
      readyState: mongoose.connection.readyState
    };
  } catch (error) {
    return {
      status: 'unhealthy',
      message: error.message,
      readyState: mongoose.connection.readyState
    };
  }
};

/**
 * Get connection status
 * @returns {boolean} Connection status
 */
const isConnectedToDatabase = () => isConnected;

module.exports = {
  connectDatabase,
  disconnectDatabase,
  checkDatabaseHealth,
  isConnectedToDatabase
};
