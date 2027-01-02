export const appointmentBookedDoctor = (patientName, date, startTime) => ({
  subject: 'New Appointment Request',
  html: `
    <h2>New Appointment Request</h2>
    <p>You have a new appointment request from <strong>${patientName}</strong></p>
    <p>Date: <strong>${date}</strong></p>
    <p>Time: <strong>${startTime}</strong></p>
    <p>Please log in to MediBook to confirm or reject this appointment.</p>
  `
});

export const appointmentConfirmedPatient = (doctorName, date, startTime) => ({
  subject: 'Appointment Confirmed',
  html: `
    <h2>Appointment Confirmed</h2>
    <p>Your appointment with <strong>Dr. ${doctorName}</strong> has been confirmed.</p>
    <p>Date: <strong>${date}</strong></p>
    <p>Time: <strong>${startTime}</strong></p>
    <p>Please be on time. Log in to MediBook to view details.</p>
  `
});

export const appointmentCancelledPatient = (doctorName, date, startTime) => ({
  subject: 'Appointment Cancelled',
  html: `
    <h2>Appointment Cancelled</h2>
    <p>Your appointment with <strong>Dr. ${doctorName}</strong> has been cancelled.</p>
    <p>Date: <strong>${date}</strong></p>
    <p>Time: <strong>${startTime}</strong></p>
    <p>Please log in to MediBook to book a new appointment.</p>
  `
});

export const appointmentCancelledDoctor = (patientName, date, startTime) => ({
  subject: 'Appointment Cancelled by Patient',
  html: `
    <h2>Appointment Cancelled</h2>
    <p><strong>${patientName}</strong> has cancelled their appointment.</p>
    <p>Date: <strong>${date}</strong></p>
    <p>Time: <strong>${startTime}</strong></p>
  `
});

export const appointmentCancelledAccountClosed = (withName, date, startTime) => ({
  subject: 'Appointment Cancelled',
  html: `
    <h2>Appointment Cancelled</h2>
    <p>Your appointment with <strong>${withName}</strong> has been cancelled because their MediBook account is no longer active.</p>
    <p>Date: <strong>${date}</strong></p>
    <p>Time: <strong>${startTime}</strong></p>
    <p>The time slot has been released. You can book again from MediBook.</p>
  `
});

export const appointmentCompletedPatient = (doctorName) => ({
  subject: 'Appointment Completed',
  html: `
    <h2>Appointment Completed</h2>
    <p>Your appointment with <strong>Dr. ${doctorName}</strong> has been marked as completed.</p>
    <p>Thank you for using MediBook. We hope you had a great experience.</p>
  `
});

export const passwordReset = (name, resetUrl, expiryMinutes) => ({
  subject: 'Reset your MediBook password',
  html: `
    <h2>Reset your password</h2>
    <p>Hello ${name},</p>
    <p>We received a request to reset your MediBook password. Click the link below to choose a new one:</p>
    <p><a href="${resetUrl}">Reset my password</a></p>
    <p>This link expires in ${expiryMinutes} minutes and can only be used once.</p>
    <p>If you did not ask for this, you can ignore this email - your password has not changed.</p>
  `
});

export const doctorApproved = (doctorName, loginUrl) => ({
  subject: 'Your MediBook account is verified',
  html: `
    <h2>You're verified</h2>
    <p>Hi Dr. ${doctorName}, your MediBook account has been verified.</p>
    <p>Log in to set your weekly availability. Patients can book you once your profile and schedule are complete.</p>
    <p><a href="${loginUrl}">Log in to MediBook</a></p>
  `
});

export const doctorRejected = (doctorName, reason, note, profileUrl) => ({
  subject: 'Your MediBook verification needs a change',
  html: `
    <h2>One thing to fix</h2>
    <p>Hi Dr. ${doctorName}, we couldn't verify your account yet.</p>
    <p>Reason: <strong>${reason}</strong></p>
    ${note ? `<p>Note: ${note}</p>` : ''}
    <p>Fix it and send your details again from your profile.</p>
    <p><a href="${profileUrl}">Open your profile</a></p>
  `
});

export const appointmentAutoConfirmedDoctor = (patientName, date, startTime) => ({
  subject: 'New Confirmed Appointment',
  html: `
    <h2>New Confirmed Appointment</h2>
    <p><strong>${patientName}</strong> has booked and paid for an appointment.</p>
    <p>Date: <strong>${date}</strong></p>
    <p>Time: <strong>${startTime}</strong></p>
    <p>It is already confirmed. Log in to MediBook to see the patient's details.</p>
  `
});


export const latePaymentSlotTaken = (doctorName, date, startTime) => ({
  subject: 'Your booking could not be completed',
  html: `
    <h2>Booking not completed</h2>
    <p>Your payment for the appointment with <strong>Dr. ${doctorName}</strong> on <strong>${date}</strong> at <strong>${startTime}</strong> arrived after the slot was released, and it has since been booked by someone else.</p>
    <p>Your payment will be refunded. Please log in to MediBook to book another slot.</p>
  `
});


export const refundSentPatient = (patientName, rupees, date) => ({
  subject: 'Your MediBook refund is on its way',
  html: `
    <h2>Refund sent</h2>
    <p>Hi ${patientName}, we have refunded <strong>₹${rupees}</strong> for your cancelled appointment on <strong>${date}</strong>.</p>
    <p>It goes back to the card, UPI account or bank you paid with, and can take 5-7 working days to show up.</p>
  `
});

export const welcomePatient = (name, loginUrl) => ({
  subject: 'Welcome to MediBook',
  html: `
    <h2>Welcome, ${name}</h2>
    <p>Your MediBook account is ready. You can now find a doctor and book an appointment.</p>
    <p><a href="${loginUrl}">Open MediBook</a></p>
  `
});

export const welcomeDoctor = (name, profileUrl) => ({
  subject: 'Welcome to MediBook',
  html: `
    <h2>Welcome, Dr. ${name}</h2>
    <p>Your MediBook account is ready. To appear to patients, get verified: add your practice details, your certificates and a profile photo from your profile.</p>
    <p><a href="${profileUrl}">Get verified</a></p>
  `
});

// Sent when the doctor sends their details and documents for review.
export const doctorVerificationSubmitted = (name) => ({
  subject: 'We received your verification details',
  html: `
    <h2>Details received</h2>
    <p>Hi Dr. ${name}, thanks for sending your details.</p>
    <p>Once your account is verified, you can set your weekly availability and patients can book you. We'll email you as soon as it's done.</p>
  `
});

export const newSignIn = (name, when) => ({
  subject: 'New sign-in to your MediBook account',
  html: `
    <h2>New sign-in</h2>
    <p>Hi ${name}, your MediBook account was just signed in to.</p>
    <p>When: <strong>${when}</strong></p>
    <p>If this was you, there's nothing to do. If it wasn't, reset your password straight away from the login page.</p>
  `
});

export const passwordChanged = (name) => ({
  subject: 'Your MediBook password was changed',
  html: `
    <h2>Password changed</h2>
    <p>Hi ${name}, the password for your MediBook account was just changed, and any other devices were signed out.</p>
    <p>If you didn't do this, reset your password from the login page straight away.</p>
  `
});
