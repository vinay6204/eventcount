const express = require("express");
const {
  createRegistration,
  getRegistrations,
  deleteRegistration,
} = require("../controllers/registrationController");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

router.post("/", createRegistration);
router.get("/", protect, getRegistrations);
router.delete("/:id", protect, deleteRegistration);

module.exports = router;
