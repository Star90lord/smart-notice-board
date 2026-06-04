require("dotenv").config(); // env sabse upar

const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");

const app = express();

// 🔹 Middlewares
app.use(cors());
app.use(express.json());

// 🔍 Debug (env read ho rahi hai ya nahi)
console.log("MONGO_URI =>", process.env.MONGO_URI);

// 🔹 MongoDB Atlas connection
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => console.log("✅ MongoDB Atlas Connected"))
  .catch((err) => console.log("❌ MongoDB Error:", err.message));

// 🔐 Auth Routes
const authRoutes = require("./routes/authRoutes");
app.use("/api/auth", authRoutes);

// 📢 Notice Routes
const noticeRoutes = require("./routes/noticeRoutes");
app.use("/notices", noticeRoutes);

// 🔹 Test Route
app.get("/", (req, res) => {
  res.send("Smart Notice Board Backend Running 🚀");
});

// 🔹 Server Start
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`✅ Server running on port ${PORT}`);
});
