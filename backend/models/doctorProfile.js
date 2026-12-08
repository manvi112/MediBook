import mongoose from "mongoose";

// Subdocument 
const availabilitySchema = new mongoose.Schema(
  {
    day: {
      type: String,
      enum: [
        'Monday',
        'Tuesday',
        'Wednesday',
        'Thursday',
        'Friday',
        'Saturday',
        'Sunday',
      ],
      required: true,
    },
    startTime: { type: String, required: true },
    endTime: { type: String, required: true },
    // a zero or negative duration would make the slot generator loop forever,
    // so the rule lives on the model too, not only in the request validator
    slotDurationMinutes: {
      type: Number,
      default: 30,
      min: [5, 'Slot duration must be at least 5 minutes'],
      max: [240, 'Slot duration cannot be longer than 4 hours'],
    },
  },
  { _id: false }
);

const doctorProfileSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    specialization: { type: String, required: true },
    qualification: { type: String },
    experienceYears: { type: Number },
    consultationFee: { type: Number },
    bio: { type: String },
    city: { type: String }, // for location-based search
    clinicAddress: { type: String },

    isApproved: { type: Boolean, default: false },
    isOnline: { type: Boolean, default: true }, // offline = not taking new bookings

    weeklyAvailability: [availabilitySchema],
    nmcRegistrationNumber: { type: String },
    documents: {
      degreeCertificate: { type: String },
      registrationCertificate: { type: String },
    },
  },
  { timestamps: true }
);

const doctorProfileModel = mongoose.model('DoctorProfile', doctorProfileSchema);

export default doctorProfileModel