// Entry point: sets up Express, connects MongoDB, mounts all API routes.
require("dns").setServers(["8.8.8.8", "1.1.1.1"]); // fixes the Atlas "querySrv ECONNREFUSED" error on some networks
require("dotenv").config();
const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");

const app = express();
app.use(cors({ origin: process.env.CLIENT_URL || true }));
app.use(express.json());

app.get("/api/health", (req, res) => res.json({ message: "Backend is working!" }));
app.use("/api/auth", require("./routes/auth"));
app.use("/api/quiz", require("./routes/quiz"));
app.use("/api/applications", require("./routes/applications"));
app.use("/api/companies", require("./routes/companies"));
app.use("/api/stats", require("./routes/stats"));
app.use("/api/announcements", require("./routes/announcements"));
app.use("/api/problems", require("./routes/problems"));
app.use("/api/experiences", require("./routes/experiences"));
app.use("/api/ai", require("./routes/ai"));

// Any error thrown inside a route lands here
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: "Server error" });
});

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => console.log("MongoDB connected"))
  .catch((e) => console.log("MongoDB error:", e.message));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
