import mongoose from "mongoose";

const appointmentSchema = new mongoose.Schema(
  {
    patient: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    doctor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },

    date: { type: Date, required: true },
    startTime: { type: String, required: true },
    endTime: { type: String, required: true },

    status: {
      type: String,
      enum: ['pending', 'confirmed', 'cancelled', 'completed', 'expired'],
      default: 'pending',
    },

    reason: { type: String }, // patient's note on symptoms

    // What the doctor's details were when this appointment was booked.
    // The fee agreed at booking is the fee for THIS appointment, so it is copied
    // here rather than read live: if the doctor raises their rate next month,
    // every past appointment would otherwise start reporting the new amount.
    doctorSnapshot: {
      specialization: { type: String },
      consultationFee: { type: Number },
    },

    // Payment hook point
    paymentStatus: {
      type: String,
      enum: ['unpaid', 'paid'],
      default: 'unpaid',
    },
  },
  { timestamps: true }
);

appointmentSchema.index(
  { doctor: 1, date: 1, startTime: 1 },
  {
    unique: true,
    partialFilterExpression: { status: { $in: ['pending', 'confirmed'] } },
  }
);

// getPatientAppointments filters on patient and sorts by date, and the duplicate
// booking check queries patient + doctor + date. Without this it scans every
// appointment in the collection.
// The doctor's side needs no index of its own: { doctor, date } is already a
// prefix of the unique index above, and MongoDB can walk an ascending index
// backwards to satisfy a descending sort.
appointmentSchema.index({ patient: 1, date: -1 });

const appointmentModel = mongoose.model('Appointment', appointmentSchema);

export default appointmentModel