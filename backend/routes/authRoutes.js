const express = require("express");
const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const { getClientIp, getCount, hit, reset } = require("../middleware/rateLimit");

const router = express.Router();

const MAX_FAILED_LOGINS = 5; // itni galat koshish ke baad...
const LOCK_WINDOW_MS = 15 * 60 * 1000; // ...15 minute ke liye block

// Do string ko "timing-safe" tarike se compare karo
// (normal === se attacker time naap kar password ka andaza laga sakta hai)
const safeEqual = (a, b) => {
  if (typeof a !== "string" || typeof b !== "string" || !b) return false;
  const hashA = crypto.createHash("sha256").update(a).digest();
  const hashB = crypto.createHash("sha256").update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
};

// Username/password se role pata karo: "admin", "scanner" ya null
const findRole = (username, password) => {
  const { ADMIN_USERNAME, ADMIN_PASSWORD, SCANNER_USERNAME, SCANNER_PASSWORD } = process.env;
  // Dono check hamesha chalao taaki time se pata na chale kaunsa account hai
  const isAdmin = safeEqual(username, ADMIN_USERNAME) & safeEqual(password, ADMIN_PASSWORD);
  const isScanner =
    safeEqual(username, SCANNER_USERNAME) & safeEqual(password, SCANNER_PASSWORD);
  if (isAdmin) return "admin";
  if (isScanner) return "scanner"; // SCANNER_* .env mein nahi hai to scanner login band
  return null;
};

// POST /api/auth/login
router.post("/login", async (req, res) => {
  const key = `login:${getClientIp(req)}`;

  try {
    // 1. Is IP se bahut galat koshish ho chuki hain -> block
    if ((await getCount(key)) >= MAX_FAILED_LOGINS) {
      return res
        .status(429)
        .json({ message: "Bahut galat koshish. 15 minute baad dobara try karein." });
    }

    const { username, password } = req.body || {};
    const role = findRole(username, password);

    // 2. Galat password -> count badhao
    if (!role) {
      await hit(key, LOCK_WINDOW_MS);
      return res.status(401).json({ message: "Invalid credentials" });
    }

    // 3. Sahi login -> count saaf, token do
    await reset(key);
    const token = jwt.sign({ username, role }, process.env.JWT_SECRET, {
      algorithm: "HS256",
      expiresIn: role === "admin" ? "1d" : "12h",
    });
    res.json({ token, role });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({ message: "Something went wrong" });
  }
});

module.exports = router;
