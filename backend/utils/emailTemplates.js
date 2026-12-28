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
