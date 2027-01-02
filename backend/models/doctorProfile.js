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

const timeOffSchema = new mongoose.Schema(
  {
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    allDay: { type: Boolean, default: true },
    startTime: { type: String },
    endTime: { type: String },
    reason: { type: String, trim: true, maxLength: 120 },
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
    specialization: { type: String },
    qualification: { type: String },
    experienceYears: { type: Number },
    consultationFee: { type: Number },
    bio: { type: String },
    city: { type: String }, // for location-based search
    clinicAddress: { type: String },


    isApproved: { type: Boolean, default: false },
    verificationStatus: {
      type: String,
      enum: ['not_submitted', 'under_review', 'approved', 'rejected'],
      default: 'not_submitted',
    },
    submittedAt: { type: Date },
    rejection: {
      reason: { type: String },
      note: { type: String },
      at: { type: Date },
    },
    photo: { type: String },
    isOnline: { type: Boolean, default: true }, // offline = not taking new bookings

    autoConfirm: { type: Boolean, default: false },

    weeklyAvailability: [availabilitySchema],
    timeOff: [timeOffSchema],
    nmcRegistrationNumber: { type: String },
    documents: {
      degreeCertificate: { type: String },
      registrationCertificate: { type: String },
    },
    documentKeys: {
      degreeCertificate: { publicId: { type: String }, format: { type: String } },
      registrationCertificate: { publicId: { type: String }, format: { type: String } },
    },
  },
  { timestamps: true }
);

// getAllDoctors always filters on isApproved and sorts by createdAt, so this index
// serves both. specialization and city are deliberately left out: they are matched
// with case-insensitive regexes, which MongoDB cannot answer from an index at all,
// so this narrows the scan to approved doctors and the regexes run over that
// smaller set. Exact or lowercased matching would be needed to index them.
doctorProfileSchema.index({ isApproved: 1, createdAt: -1 });

const doctorProfileModel = mongoose.model('DoctorProfile', doctorProfileSchema);

export default doctorProfileModel