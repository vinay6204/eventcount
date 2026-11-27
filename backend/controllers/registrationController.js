const Registration = require("../models/Registration");

// POST /api/registrations  (public)
const createRegistration = async (req, res) => {
  try {
    const { name, email, phone, eventName, guests } = req.body;
    if (!name || !email || !phone) {
      return res.status(400).json({ message: "Name, email and phone are required" });
    }
    // Frontend se guests string mein aa sakta hai, isliye Number banao
    const guestCount = Number(guests) || 0;
    if (!Number.isInteger(guestCount) || guestCount < 0 || guestCount > 5) {
      return res.status(400).json({ message: "Guests 0 se 5 ke beech hone chahiye" });
    }

    const registration = await Registration.create({
      name,
      email,
      phone,
      eventName,
      guests: guestCount,
    });
    res.status(201).json(registration);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// GET /api/registrations  (admin)
const getRegistrations = async (req, res) => {
  try {
    const registrations = await Registration.find().sort({ createdAt: -1 });
    const count = registrations.length;
    // Sab registrations ke guests jodo (purane records mein guests nahi hai, isliye || 0)
    const totalGuests = registrations.reduce((sum, r) => sum + (r.guests || 0), 0);
    // Har registration khud 1 insaan + uske guests
    const totalPeople = count + totalGuests;
    // Kitne log entry le chuke hain
    const checkedInCount = registrations.filter((r) => r.checkedIn).length;

    res.json({ count, totalGuests, totalPeople, checkedInCount, registrations });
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

// PATCH /api/registrations/checkin/:ticketId  (admin) -> QR scan hone par entry do
const checkInRegistration = async (req, res) => {
  try {
    const registration = await Registration.findOne({ ticketId: req.params.ticketId });
    if (!registration) {
      return res.status(404).json({ message: "Invalid QR - ye ticket exist nahi karta" });
    }

    // Ek QR se do baar entry nahi
    if (registration.checkedIn) {
      return res.status(409).json({
        message: "Ye QR pehle hi use ho chuka hai",
        registration,
      });
    }

    registration.checkedIn = true;
    registration.checkedInAt = new Date();
    await registration.save();

    res.json({ message: "Entry allowed", registration });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  createRegistration,
  getRegistrations,
  deleteRegistration,
  checkInRegistration,
};
