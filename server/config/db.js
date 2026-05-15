const mongoose = require('mongoose');

/**
 * Connects to MongoDB with enhanced error handling and connection management.
 */
const connectDB = async () => {
    try {
        const conn = await mongoose.connect(process.env.MONGO_URI, {
            // Options can be added here if needed for specific environments
            // Most modern Mongoose versions handle defaults well
        });

        console.log(`🚀 MongoDB Connected: ${conn.connection.host}`);
        
        // Listen for connection errors after initial connection
        mongoose.connection.on('error', (err) => {
            console.error(`❌ MongoDB connection error: ${err}`);
        });

        mongoose.connection.on('disconnected', () => {
            console.warn('⚠️ MongoDB disconnected. Attempting to reconnect...');
        });

    } catch (error) {
        console.error(`🔴 Critical Error connecting to MongoDB: ${error.message}`);
        // Exit process with failure
        process.exit(1);
    }
};

module.exports = connectDB;
