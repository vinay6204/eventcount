const mongoose = require("mongoose");
const Registration = require("../models/Registration");
const { checkEmail } = require("../utils/emailCheck");

const PHONE_REGEX = /^\+?[0-9\s-]{7,20}$/; // jaise 9876543210, +91 98765-43210
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Andar ka error user ko mat dikhao, sirf server log mein likho
const serverError = (res, error) => {
  console.error(error);
  res.status(500).json({ message: "Something went wrong, dobara try karein" });
};

// Form ka data check karo. Galti ho to message return, sab theek ho to null
const validate = ({ name, email, phone, eventName, guests }) => {
  // typeof check: koi text ki jagah object/array na bhej de
  if (typeof name !== "string" || name.trim().length < 2 || name.trim().length > 80) {
    return "Naam 2 se 80 akshar ka hona chahiye";
  }
  if (typeof email !== "string") {
    return "Sahi email daalein"; // pura email check neeche checkEmail() mein hota hai
  }
  if (typeof phone !== "string" || !PHONE_REGEX.test(phone.trim())) {
    return "Sahi phone number daalein";
  }
  if (eventName !== undefined && (typeof eventName !== "string" || eventName.length > 100)) {
    return "Event ka naam sahi nahi hai";
  }
  const guestCount = Number(guests ?? 0);
  if (!Number.isInteger(guestCount) || guestCount < 0 || guestCount > 5) {
    return "Guests 0 se 5 ke beech hone chahiye";
  }
  return null;
};

// POST /api/registrations  (public)
const createRegistration = async (req, res) => {
  try {
    const body = req.body || {};
    const errorMessage = validate(body);
    if (errorMessage) {
      return res.status(400).json({ message: errorMessage });
    }

    // Email asli hai? (format + typo + temporary email + domain exist karta hai)
    const emailError = await checkEmail(body.email);
    if (emailError) {
      return res.status(400).json({ message: emailError });
    }

    const email = body.email.trim().toLowerCase();

    // Ek email se ek hi registration
    const existing = await Registration.exists({ email });
    if (existing) {
      return res.status(409).json({
        message: "Is email se pehle hi registration ho chuka hai. QR chahiye to organiser se sampark karein.",
      });
    }

    // Sirf ye fields lo - user khud ticketId / checkedIn set nahi kar sakta
    const registration = await Registration.create({
      name: body.name.trim(),
      email,
      phone: body.phone.trim(),
      eventName: body.eventName?.trim(),
      guests: Number(body.guests ?? 0),
    });

    // User ko sirf utna hi bhejo jitna QR ticket ke liye chahiye
    res.status(201).json({
      name: registration.name,
      guests: registration.guests,
      ticketId: registration.ticketId,
    });
  } catch (error) {
    serverError(res, error);
  }
};

// GET /api/registrations  (sirf admin)
const getRegistrations = async (req, res) => {
  try {
    // lean(): halka aur tez. select(): sirf zaroori fields
    const registrations = await Registration.find()
      .select("name email phone guests checkedIn checkedInAt createdAt")
      .sort({ createdAt: -1 })
      .lean();

    const count = registrations.length;
    // Sab registrations ke guests jodo (purane records mein guests nahi hai, isliye || 0)
    const totalGuests = registrations.reduce((sum, r) => sum + (r.guests || 0), 0);
    // Har registration khud 1 insaan + uske guests
    const totalPeople = count + totalGuests;
    // Kitne log entry le chuke hain
    const checkedInCount = registrations.filter((r) => r.checkedIn).length;

    res.json({ count, totalGuests, totalPeople, checkedInCount, registrations });
  } catch (error) {
    serverError(res, error);
  }
};

// DELETE /api/registrations/:id  (sirf admin)
const deleteRegistration = async (req, res) => {
  try {
    // Galat id format -> seedha 404 (warna database error aata)
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: "Registration not found" });
    }
    const registration = await Registration.findByIdAndDelete(req.params.id);
    if (!registration) {
      return res.status(404).json({ message: "Registration not found" });
    }
    res.json({ message: "Registration deleted" });
  } catch (error) {
    serverError(res, error);
  }
};

// PATCH /api/registrations/checkin/:ticketId  (admin ya scanner) -> QR scan hone par entry do
const checkInRegistration = async (req, res) => {
  try {
    const { ticketId } = req.params;
    if (!UUID_REGEX.test(ticketId)) {
      return res.status(404).json({ message: "Invalid QR - ye ticket exist nahi karta" });
    }

    // Check aur update EK hi step mein (atomic):
    // do scanner ek saath same QR scan karein to bhi sirf ek ko "Entry allowed" milega
    const registration = await Registration.findOneAndUpdate(
      { ticketId, checkedIn: { $ne: true } },
      { $set: { checkedIn: true, checkedInAt: new Date() } },
      { new: true }
    )
      .select("name guests checkedInAt")
      .lean();

    if (registration) {
      return res.json({ message: "Entry allowed", registration });
    }

    // Update nahi hua -> ya to ticket hai hi nahi, ya pehle use ho chuka hai
    const existing = await Registration.findOne({ ticketId })
      .select("name guests checkedInAt")
      .lean();
    if (!existing) {
      return res.status(404).json({ message: "Invalid QR - ye ticket exist nahi karta" });
    }
    res.status(409).json({ message: "Ye QR pehle hi use ho chuka hai", registration: existing });
  } catch (error) {
    serverError(res, error);
  }
};

module.exports = {
  createRegistration,
  getRegistrations,
  deleteRegistration,
  checkInRegistration,
};
