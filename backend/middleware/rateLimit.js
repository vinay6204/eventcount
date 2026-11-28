const RateLimit = require("../models/RateLimit");

// User ka asli IP nikalo. Vercel "x-real-ip" khud set karta hai (user ise badal nahi sakta)
const getClientIp = (req) =>
  req.headers["x-real-ip"] || req.headers["x-forwarded-for"]?.split(",")[0].trim() || req.ip;

// Abhi ki window mein kitni baar hua (bina badhaye)
const getCount = async (key) => {
  const doc = await RateLimit.findOne({ key, expiresAt: { $gt: new Date() } }).lean();
  return doc ? doc.count : 0;
};

// Count 1 badhao aur naya count return karo
const hit = async (key, windowMs) => {
  const now = new Date();

  // Window chal rahi hai -> count badhao
  const doc = await RateLimit.findOneAndUpdate(
    { key, expiresAt: { $gt: now } },
    { $inc: { count: 1 } },
    { new: true }
  );
  if (doc) return doc.count;

  // Window khatam ya pehli baar -> 1 se shuru karo
  try {
    await RateLimit.findOneAndUpdate(
      { key },
      { $set: { count: 1, expiresAt: new Date(now.getTime() + windowMs) } },
      { upsert: true }
    );
  } catch (error) {
    if (error.code !== 11000) throw error; // do request ek saath aayi, koi baat nahi
  }
  return 1;
};

const reset = (key) => RateLimit.deleteOne({ key });

// Middleware: ek IP se windowMs mein max se zyada request -> 429
const rateLimit = ({ name, max, windowMs, message }) => {
  return async (req, res, next) => {
    try {
      const count = await hit(`${name}:${getClientIp(req)}`, windowMs);
      if (count > max) {
        return res.status(429).json({ message });
      }
    } catch (error) {
      // Rate limiter fail ho to bhi site band nahi honi chahiye
      console.error("Rate limit error:", error.message);
    }
    next();
  };
};

module.exports = { rateLimit, getClientIp, getCount, hit, reset };
