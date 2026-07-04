const mongoose = require("mongoose");

const connectDB = async () => {
  try {
    const connStr = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/corporate-lms";
    
    console.log(`Connecting to MongoDB at: ${connStr.replace(/:([^@:]+)@/, ":****@")}...`);
    
    const conn = await mongoose.connect(connStr);
    
    console.log(`MongoDB Connected successfully: ${conn.connection.host}`);
  } catch (error) {
    console.error(`MongoDB Connection Error: ${error.message}`);
    process.exit(1); // Exit process with failure
  }
};

module.exports = connectDB;
