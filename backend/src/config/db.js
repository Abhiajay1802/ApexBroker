import mongoose from 'mongoose';

let isMockMode = false;

export const connectDB = async () => {
  try {
    const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/stock_broker';
    console.log(`[Database] Attempting connection to MongoDB: ${mongoUri.replace(/:([^@]+)@/, ':****@')}`);
    
    // Set connection timeout to 4 seconds to fail fast if DB is down
    await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 4000,
    });
    
    console.log('[Database] MongoDB Connected successfully.');
    isMockMode = false;
  } catch (error) {
    console.error(`[Database] Connection Error: ${error.message}`);
    console.warn('[Database] FALLBACK: Failed to connect to MongoDB. Starting backend in MOCK DATABASE mode.');
    isMockMode = true;
  }
};

export const checkMockMode = () => isMockMode;
