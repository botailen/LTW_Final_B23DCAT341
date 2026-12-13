const mongoose = require("mongoose");
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "../.env") });

const MONGO_URL =
  process.env.MONGO_URL ||
  process.env.MONGODB_URI ||
  "mongodb://127.0.0.1:27017/photo_sharing";

let isConnected = false;

async function connectDB(timeoutMs = 3000) {
  if (isConnected) return mongoose.connection;
  try {
    const conn = await mongoose.connect(MONGO_URL, {
      serverSelectionTimeoutMS: timeoutMs,
    });
    isConnected = true;
    console.log(`MongoDB Connected: ${conn.connection.host}`);
    return conn;
  } catch (error) {
    isConnected = false;
    throw error;
  }
}

module.exports = {
  connectDB,
  MONGO_URL,
  getIsConnected: () => isConnected,
};
