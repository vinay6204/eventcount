const mongoose = require("mongoose");

// Connection ek baar banao aur dobara use karo
// (Vercel par har request ke liye naya connection banana slow hota hai)
let connectionPromise = null;

const connectDB = async () => {
  if (mongoose.connection.readyState === 1) return; // pehle se connected

  if (!connectionPromise) {
    connectionPromise = mongoose
      .connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 10000 })
      .then((conn) => {
        console.log(`MongoDB connected: ${conn.connection.host}`);
      })
      .catch((error) => {
        connectionPromise = null; // agli request par dobara try karega
        console.error(`MongoDB connection error: ${error.message}`);
        throw error;
      });
  }

  return connectionPromise;
};

module.exports = connectDB;
