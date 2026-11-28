const express = require("express");
const {
  createRegistration,
  getRegistrations,
  deleteRegistration,
  checkInRegistration,
} = require("../controllers/registrationController");
const { protect, allow } = require("../middleware/authMiddleware");
const { rateLimit } = require("../middleware/rateLimit");

const router = express.Router();

// Spam se bachav: ek IP se 10 minute mein max 20 registration
// (limit thodi badi rakhi hai kyunki ek WiFi/mobile network par kai log ek hi IP share karte hain)
const registerLimit = rateLimit({
  name: "register",
  max: 20,
  windowMs: 10 * 60 * 1000,
  message: "Bahut zyada registrations. Thodi der baad try karein.",
});

router.post("/", registerLimit, createRegistration); // public
router.get("/", protect, allow("admin"), getRegistrations); // sirf admin
router.delete("/:id", protect, allow("admin"), deleteRegistration); // sirf admin
router.patch("/checkin/:ticketId", protect, allow("admin", "scanner"), checkInRegistration);

module.exports = router;
