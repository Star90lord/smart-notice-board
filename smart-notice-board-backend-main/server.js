const path = require("path");
require("dotenv").config({ path: path.join(__dirname, ".env") });

const express = require("express");
const cors = require("cors");

const app = express();

app.use(
  cors({
    origin: process.env.CLIENT_ORIGIN || "*",
    credentials: false,
  })
);

// Simple request logger for debugging
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} ${req.method} ${req.originalUrl}`);
  if (req.method !== "GET") {
    console.log("Body:", JSON.stringify(req.body));
  }
  next();
});
app.use(express.json());

app.get("/", (req, res) => {
  res.json({
    message: "Smart Notice Board backend is running",
    status: "ok",
  });
});

app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api/notices", require("./routes/noticeRoutes"));

app.use((req, res) => {
  res.status(404).json({ message: "Route not found" });
});

// Error handler - logs and returns JSON
app.use((err, req, res, next) => {
  console.error("Express error:", err && err.stack ? err.stack : err);
  if (res.headersSent) return next(err);
  res.status(500).json({ message: (err && err.message) || "Internal server error" });
});

const dataStore = require("./storage/dataStore");

process.on("unhandledRejection", (reason, promise) => {
  console.error("Unhandled Rejection:", reason);
});

process.on("uncaughtException", (err) => {
  console.error("Uncaught Exception:", err);
});

const PORT = process.env.PORT || 5000;

(async () => {
  try {
    await dataStore.init();
    console.log("Data store initialized");
    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  } catch (err) {
    console.error("Failed to initialize data store:", err);
    process.exit(1);
  }
})();
