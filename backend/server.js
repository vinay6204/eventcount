require("dotenv").config();
const express = require("express");
const cors = require("cors");
const connectDB = require("./config/db");

const registrationRoutes = require("./routes/registrationRoutes");
const authRoutes = require("./routes/authRoutes");

const app = express();

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => res.send("API is running"));
app.get("/api", (req, res) => res.send("API is running"));

// Har API request se pehle database connected hona chahiye
app.use("/api", async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch {
    res.status(500).json({ message: "Database se connect nahi ho paaya" });
  }
});

app.use("/api/auth", authRoutes);
app.use("/api/registrations", registrationRoutes);

// Local par server chalao. Vercel par app.listen ki zarurat nahi, wo khud chalata hai
if (!process.env.VERCEL) {
  const PORT = process.env.PORT || 5000;
  app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
  connectDB().catch(() => {}); // start hote hi connect karne ki koshish
}

module.exports = app;
