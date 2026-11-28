require("dotenv").config();
const express = require("express");
const helmet = require("helmet");
const connectDB = require("./config/db");

const registrationRoutes = require("./routes/registrationRoutes");
const authRoutes = require("./routes/authRoutes");

const app = express();

// Security headers (x-powered-by bhi hata deta hai, taaki pata na chale Express hai)
app.use(helmet());

// CORS nahi lagaya: frontend aur backend ek hi domain par hain (Vercel par /api, local par vite proxy)
// isliye doosri websites browser se hamari API call nahi kar payengi

// JSON body max 10kb - bada data bhej kar server pareshan na kare
app.use(express.json({ limit: "10kb" }));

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

// Galat JSON ya koi bhi anjaan error -> andar ki detail user ko mat dikhao
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ message: "Galat data bheja gaya" });
  }
  if (err.type === "entity.too.large") {
    return res.status(413).json({ message: "Data bahut bada hai" });
  }
  console.error(err);
  res.status(500).json({ message: "Something went wrong" });
});

// Local par server chalao. Vercel par app.listen ki zarurat nahi, wo khud chalata hai
if (!process.env.VERCEL) {
  const PORT = process.env.PORT || 5000;
  app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
  connectDB().catch(() => {}); // start hote hi connect karne ki koshish
}

module.exports = app;
