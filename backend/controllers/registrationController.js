const Registration = require("../models/Registration");

// POST /api/registrations  (public)
const createRegistration = async (req, res) => {
  try {
    const { name, email, phone, eventName } = req.body;
    if (!name || !email || !phone) {
      return res.status(400).json({ message: "Name, email and phone are required" });
    }
    const registration = await Registration.create({ name, email, phone, eventName });
    res.status(201).json(registration);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// GET /api/registrations  (admin)
const getRegistrations = async (req, res) => {
  try {
    const registrations = await Registration.find().sort({ createdAt: -1 });
    res.json({ count: registrations.length, registrations });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// DELETE /api/registrations/:id  (admin)
const deleteRegistration = async (req, res) => {
  try {
    const registration = await Registration.findByIdAndDelete(req.params.id);
    if (!registration) {
      return res.status(404).json({ message: "Registration not found" });
    }
    res.json({ message: "Registration deleted" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { createRegistration, getRegistrations, deleteRegistration };
