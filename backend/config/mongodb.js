import mongoose from "mongoose";
import { getDatabaseName, getMongoUri } from "./databaseUri.js";

async function connectDB() {
  try {
    await mongoose.connect(getMongoUri());
    console.log(`MongoDB connected (database: ${getDatabaseName()})`);
  } catch (err) {
    console.error('MongoDB connection failed:', err.message);
    process.exit(1);
  }

  mongoose.connection.on('error', (err) => {
    console.error('MongoDB error after initial connection:', err.message);
  });
}


export default connectDB
