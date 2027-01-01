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
      enum: ['awaiting_payment', 'pending', 'confirmed', 'cancelled', 'completed', 'expired'],
      default: 'pending',
    },

    holdExpiresAt: { type: Date },

    reason: { type: String }, // patient's note on symptoms

    // What the doctor's details were when this appointment was booked.
    // The fee agreed at booking is the fee for THIS appointment, so it is copied
    // here rather than read live: if the doctor raises their rate next month,
    // every past appointment would otherwise start reporting the new amount.
    doctorSnapshot: {
      specialization: { type: String },
      consultationFee: { type: Number },
    },

    paymentStatus: {
      type: String,
      enum: ['unpaid', 'paid'],
      default: 'unpaid',
    },

    // Details of the payment, filled in step by step:
    // orderId when the server asks Razorpay for an order, paymentId and paidAt
    // once Razorpay confirms it. method says how it was paid: 'online' through
    // Razorpay, or 'clinic' when the doctor marks a payment taken at reception.
    // amount is in paise (Razorpay's unit): Rs 500 is stored as 50000.
    payment: {
      orderId: { type: String },
      paymentId: { type: String },
      amount: { type: Number },
      method: { type: String, enum: ['online', 'clinic'] },
      paidAt: { type: Date },
    },

    // Who cancelled it. Decides the refund: a doctor, an admin (deactivation) or
    // the system (a late payment for a slot already taken) refunds in full; a
    // patient cancelling with notice gets PATIENT_REFUND_PERCENT back.
    cancelledBy: { type: String, enum: ['patient', 'doctor', 'admin', 'system'] },

    // true while a PAID, cancelled appointment still owes the patient money.
    // It lists the appointment on the doctor's Refunds page, and goes back to
    // false once the refund is sent.
    refundDue: { type: Boolean, default: false },

    // The refund itself, filled in step by step:
    //   amount       in paise, worked out when the appointment is cancelled
    //   status       sending   -> the doctor pressed Refund and it is in flight
    //                pending   -> Razorpay accepted it, the bank is processing
    //                processed -> the money is back with the patient
    //                failed    -> Razorpay refused; it can be tried again
    //   method       online (back through Razorpay) or clinic (handed back at
    //                the desk, for a payment that was taken at the clinic)
    refund: {
      amount: { type: Number },
      status: { type: String, enum: ['sending', 'pending', 'processed', 'failed'] },
      refundId: { type: String },
      method: { type: String, enum: ['online', 'clinic'] },
      failureReason: { type: String },
      processedAt: { type: Date },
    },
  },
  { timestamps: true }
);

appointmentSchema.index(
  { doctor: 1, date: 1, startTime: 1 },
  {
    unique: true,
    // awaiting_payment is included so a slot being paid for counts as taken.
    // Changing this list needs scripts/migratePaymentIndex.js to rebuild the index.
    partialFilterExpression: { status: { $in: ['awaiting_payment', 'pending', 'confirmed'] } },
  }
);

// One live appointment per patient, per doctor, per day. bookAppointment also
// checks this before saving, but a check followed by a save can be beaten by two
// requests arriving together (two tabs booking 10:00 and 11:00 at once): both
// pass the check, both save. The database applies this rule to the save itself,
// so the second one is rejected however close together they arrive.
// Changing this needs scripts/migrateAppointmentIndexes.js.
appointmentSchema.index(
  { patient: 1, doctor: 1, date: 1 },
  {
    unique: true,
    name: 'one_booking_per_patient_doctor_day',
    partialFilterExpression: { status: { $in: ['awaiting_payment', 'pending', 'confirmed'] } },
  }
);

// The webhook finds an appointment by its Razorpay order id. sparse: only
// appointments that have an order are put in this index.
appointmentSchema.index({ 'payment.orderId': 1 }, { sparse: true });

// getPatientAppointments filters on patient and sorts by date, and the duplicate
// booking check queries patient + doctor + date. Without this it scans every
// appointment in the collection.
// The doctor's side needs no index of its own: { doctor, date } is already a
// prefix of the unique index above, and MongoDB can walk an ascending index
// backwards to satisfy a descending sort.
appointmentSchema.index({ patient: 1, date: -1 });

const appointmentModel = mongoose.model('Appointment', appointmentSchema);

export default appointmentModel