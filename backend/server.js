/* global process */

import "dotenv/config";
import app from "./app.js";
import connectDB from "./config/db.js";

const PORT = process.env.PORT || 5000;

// Fail fast with a clear message instead of failing on every request later
const validateEnvironment = () => {
  const problems = [];
  if (!process.env.MONGO_URI) problems.push("MONGO_URI is not set");
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 16) {
    problems.push("JWT_SECRET must be set and at least 16 characters long");
  }
  if (problems.length) {
    console.error("Invalid environment configuration:\n - " + problems.join("\n - "));
    process.exit(1);
  }
};

validateEnvironment();

const startServer = async () => {
  try {
    // Connect to MongoDB before starting the server
    await connectDB();

    // Start the EVOLVO backend
    app.listen(PORT, () => {
      console.log(`EVOLVO backend running on port ${PORT}`);
      console.log(`Health check: http://localhost:${PORT}/api/health`);
    });
  } catch (error) {
    console.error("Failed to start EVOLVO backend:", error.message);
    process.exit(1);
  }
};

startServer();