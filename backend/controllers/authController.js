import bcrypt from 'bcrypt'
import crypto from 'crypto';
import userModel from '../models/user.js';
import doctorProfileModel from '../models/doctorProfile.js';
import patientProfileModel from '../models/patientProfile.js';
import { regenerateSession } from '../utils/session.js';
import sendEmail from '../utils/sendEmail.js';
import {
  doctorRegistrationReceived,
  newSignIn,
  passwordChanged,
  passwordReset,
  welcomePatient,
} from '../utils/emailTemplates.js';
import { defaultWeeklyAvailability } from '../config/defaults.js';

// Request bodies are already checked by the Zod validators on the routes,
// so these handlers only deal with things the database must answer.
// Unexpected failures are thrown and handled centrally by errorHandler.

const signupPatient = async (req, res) => {
  const { name, email, password, phone } = req.body;

  const userExists = await userModel.findOne({ email });
  if (userExists) {
    return res.status(409).json({ success: false, message: 'Email already in use' });
  }

  const salt = await bcrypt.genSalt(10);
  const hashedPassword = await bcrypt.hash(password, salt);

  const patient = await userModel.create({
    name,
    email,
    password: hashedPassword,
    role: 'patient',
    phone,
  });

  try {
    await patientProfileModel.create({ user: patient._id });
  } catch (error) {
    // never leave a user behind without their profile
    await userModel.findByIdAndDelete(patient._id);
    throw error;
  }

  // new session id before storing anything in it
  await regenerateSession(req);
  req.session.userId = patient._id;
  req.session.role = patient.role;
  req.session.issuedAt = Date.now();

  sendEmail({ to: patient.email, ...welcomePatient(patient.name, process.env.CLIENT_URL) });

  res.status(201).json({ success: true, message: 'Patient signed up successfully' });
};


const signupDoctor = async (req, res) => {
  const { name, email, password, phone, specialization, city, nmcRegistrationNumber } = req.body;

  const degreeCertificate = req.files?.degreeCertificate?.[0]?.path;
  const registrationCertificate = req.files?.registrationCertificate?.[0]?.path;

  if (!degreeCertificate || !registrationCertificate) {
    return res.status(400).json({ success: false, message: 'Both documents are required' });
  }

  const userExists = await userModel.findOne({ email });
  if (userExists) {
    return res.status(409).json({ success: false, message: 'Email already in use' });
  }

  const salt = await bcrypt.genSalt(10);
  const hashedPassword = await bcrypt.hash(password, salt);

  const doctor = await userModel.create({
    name,
    email,
    password: hashedPassword,
    role: 'doctor',
    phone,
  });

  try {
    await doctorProfileModel.create({
      user: doctor._id,
      specialization,
      city,
      isApproved: false,
      weeklyAvailability: defaultWeeklyAvailability(),
      nmcRegistrationNumber,
      documents: {
        degreeCertificate,
        registrationCertificate,
      },
    });
  } catch (error) {
    await userModel.findByIdAndDelete(doctor._id);
    throw error;
  }

  sendEmail({ to: doctor.email, ...doctorRegistrationReceived(doctor.name) });

  // no session here: the doctor can log in only after an admin approves the account
  res.status(201).json({
    success: true,
    message: 'Signed up successfully. Your account is pending admin approval.',
  });
};


const login = async (req, res) => {
  const { email, password } = req.body;

  const user = await userModel.findOne({ email });
  if (!user) {
    return res.status(400).json({ success: false, message: 'Invalid credentials' });
  }

  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) {
    return res.status(400).json({ success: false, message: 'Invalid credentials' });
  }

  // checked after the password, so only someone who knows the password learns
  // anything about the state of the account
  if (user.isActive === false) {
    return res.status(403).json({ success: false, message: 'This account has been deactivated' });
  }

  if (user.role === 'doctor') {
    const profile = await doctorProfileModel.findOne({ user: user._id });
    if (!profile || !profile.isApproved) {
      return res.status(403).json({ success: false, message: 'Your account is pending admin approval' });
    }
  }

  // new session id before storing anything in it, see utils/session.js
  await regenerateSession(req);
  req.session.userId = user._id;
  req.session.role = user.role;
  // compared against passwordChangedAt on every request, see middleware/auth.js
  req.session.issuedAt = Date.now();

  sendEmail({ to: user.email, ...newSignIn(user.name, signInTime()) });

  const { password: _, ...userWithoutPassword } = user.toObject();
  res.status(200).json({ success: true, user: userWithoutPassword });
};


const signInTime = () =>
  new Date().toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });

const checkEmail = async (req, res) => {
  const taken = await userModel.exists({ email: req.body.email });
  res.status(200).json({ success: true, available: !taken });
};

const changePassword = async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  const user = await userModel.findById(req.session.userId);
  if (!user) {
    return res.status(404).json({ success: false, message: 'Account not found' });
  }

  const isMatch = await bcrypt.compare(currentPassword, user.password);
  if (!isMatch) {
    return res.status(400).json({
      success: false,
      message: 'Your current password is incorrect',
      errors: [{ field: 'currentPassword', message: 'Your current password is incorrect' }],
    });
  }

  const salt = await bcrypt.genSalt(10);
  user.password = await bcrypt.hash(newPassword, salt);
  const changedAt = new Date();
  user.passwordChangedAt = changedAt;
  await user.save();

  req.session.issuedAt = changedAt.getTime() + 1;

  sendEmail({ to: user.email, ...passwordChanged(user.name) });

  res.status(200).json({ success: true, message: 'Password changed' });
};

const logout = async (req, res, next) => {
  req.session.destroy((err) => {
    if (err) return next(err);
    res.clearCookie('connect.sid');
    res.status(200).json({ success: true, message: 'Logged out successfully' });
  });
};

// protect has already loaded the user onto req.user, so no second query is needed
const getMe = async (req, res) => {
  res.status(200).json({ success: true, user: req.user });
};

const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

const RESET_TOKEN_MINUTES = 15;

const forgotPassword = async (req, res) => {
  const { email } = req.body;

  const user = await userModel.findOne({ email, isActive: { $ne: false } });

  if (user) {
    const token = crypto.randomBytes(32).toString('hex');

    user.resetPasswordToken = hashToken(token);
    user.resetPasswordExpires = new Date(Date.now() + RESET_TOKEN_MINUTES * 60 * 1000);
    await user.save();

    const resetUrl = `${process.env.CLIENT_URL}/reset-password?token=${token}`;
    const { subject, html } = passwordReset(user.name, resetUrl, RESET_TOKEN_MINUTES);

    // not awaited: sending mail is slow, and whether it succeeds must not change
    // the response, which is deliberately identical in every case
    sendEmail({ to: user.email, subject, html });
  }

  res.status(200).json({
    success: true,
    message: 'If that email is registered, a reset link is on its way.',
  });
};

const resetPassword = async (req, res) => {
  const { token, password } = req.body;

  const user = await userModel.findOne({
    resetPasswordToken: hashToken(token),
    resetPasswordExpires: { $gt: new Date() },
  });

  if (!user) {
    return res.status(400).json({
      success: false,
      message: 'This reset link is invalid or has expired. Please request a new one.',
    });
  }

  const salt = await bcrypt.genSalt(10);
  user.password = await bcrypt.hash(password, salt);

  // every session that already exists started before this moment, so
  // middleware/auth.js will refuse all of them - including one an attacker
  // might be holding, which is the usual reason for resetting a password
  user.passwordChangedAt = new Date();

  user.resetPasswordToken = undefined;
  user.resetPasswordExpires = undefined;
  await user.save();

  res.status(200).json({ success: true, message: 'Password updated. You can now log in.' });
};

export { signupDoctor, signupPatient, login, logout, getMe, forgotPassword, resetPassword, checkEmail, changePassword }
