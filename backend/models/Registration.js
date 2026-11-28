const mongoose = require("mongoose");
const crypto = require("crypto");

const registrationSchema = new mongoose.Schema(
  {
    // maxlength: koi bahut lamba text bhar ke database na bhar de
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, trim: true, lowercase: true, maxlength: 120, index: true },
    phone: { type: String, required: true, trim: true, maxlength: 20 },
    eventName: { type: String, trim: true, maxlength: 100 },
    // User ke saath kitne guest aa rahe hain (0 se 5 tak)
    guests: { type: Number, default: 0, min: 0, max: 5 },
    // QR ke andar yahi code hoga. Random hai taaki koi guess na kar sake
    ticketId: {
      type: String,
      unique: true,
      sparse: true, // purane records jinke paas ticketId nahi hai unke liye
      default: () => crypto.randomUUID(),
    },
    // Event par aa gaya ya nahi
    checkedIn: { type: Boolean, default: false },
    checkedInAt: { type: Date },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Registration", registrationSchema);
