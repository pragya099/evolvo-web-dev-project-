/* global process */

import mongoose from "mongoose";

const connectDB = async () => {
  try {
    const connection = await mongoose.connect(process.env.MONGO_URI, {
      dbName: process.env.DB_NAME || "evolvo",
    });

    console.log(
      `MongoDB connected successfully: ${connection.connection.host}`
    );

    console.log(
      `Database name: ${connection.connection.name}`
    );
  } catch (error) {
    console.error("MongoDB connection failed:", error.message);
    throw error;
  }
};

export default connectDB;