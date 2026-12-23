const mongoose = require("mongoose");
const env = require("./env");

async function connectDB(uri = env.mongodbUri) {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  mongoose.set("strictQuery", true);

  const conn = await mongoose.connect(uri, {
    autoIndex: true,
  });

  if (env.nodeEnv !== "test") {
    console.log(`MongoDB connected: ${conn.connection.host}`);
  }
  return conn.connection;
}

async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

module.exports = { connectDB, disconnectDB };

