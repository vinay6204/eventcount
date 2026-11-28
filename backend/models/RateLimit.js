const mongoose = require("mongoose");

// Kis IP ne kitni baar request ki - rate limiting ke liye
// (Vercel par har request alag server par ja sakti hai, isliye count database mein rakhte hain)
const rateLimitSchema = new mongoose.Schema({
  key: { type: String, required: true, unique: true }, // jaise "login:1.2.3.4"
  count: { type: Number, default: 0 },
  // Is time ke baad record apne aap delete ho jayega (MongoDB TTL index)
  expiresAt: { type: Date, required: true, index: { expires: 0 } },
});

module.exports = mongoose.model("RateLimit", rateLimitSchema);
