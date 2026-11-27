const express = require("express");
const {
  createRegistration,
  getRegistrations,
  deleteRegistration,
  checkInRegistration,
} = require("../controllers/registrationController");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

router.post("/", createRegistration);
router.get("/", protect, getRegistrations);
router.patch("/checkin/:ticketId", protect, checkInRegistration);
router.delete("/:id", protect, deleteRegistration);

module.exports = router;
