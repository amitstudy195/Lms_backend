require("dotenv").config({ path: require("path").join(__dirname, ".env") });
const express = require("express");
const cors = require("cors");
const connectDB = require("./config/db");
const apiRoutes = require("./routes/api");

const app = express();

// 1. Connect Database
connectDB();

// 2. Middlewares
app.use(cors());
app.use(express.json()); // Parses incoming json payloads

// Simple request logger
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
  next();
});

// 3. Routes
app.use("/api", apiRoutes);

// Root Route Greeting
app.get("/", (req, res) => {
  const serverPort = process.env.PORT || 5000;
  res.status(200).json({
    success: true,
    message: "TechCorp LMS API Server is running successfully!",
    healthcheck: `http://localhost:${serverPort}/api/health`,
    environment: process.env.NODE_ENV || "development"
  });
});

// Base Status Route
app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "LMS Server is healthy and running",
    timestamp: new Date()
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    success: false,
    message: "An internal server error occurred",
    error: process.env.NODE_ENV === "development" ? err.message : {}
  });
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`LMS Server running in ${process.env.NODE_ENV || "development"} mode on port ${PORT}`);
  console.log(`Healthcheck endpoint: http://localhost:${PORT}/api/health`);
});
