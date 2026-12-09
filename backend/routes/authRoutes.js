import express from 'express'
import { getMe, login, logout, signupDoctor, signupPatient } from '../controllers/authController.js';
import protect from '../middleware/auth.js';
import upload from '../middleware/upload.js';
import validate from '../middleware/validate.js';
import cleanupUploads from '../middleware/cleanupUploads.js';
import { loginLimiter, signupLimiter } from '../middleware/rateLimit.js';
import { loginSchema, signupDoctorSchema, signupPatientSchema } from '../validators/authValidators.js';

const authRouter = express.Router();

authRouter.post('/signup/patient', signupLimiter, validate(signupPatientSchema), signupPatient);

// the limiter runs before upload, so a blocked request never sends files to Cloudinary;
// upload runs before validate because multer is what fills req.body for a multipart form;
// cleanupUploads sits between them so it can remove the files if validation then fails
authRouter.post('/signup/doctor',
  signupLimiter,
  upload.fields([
    { name: 'degreeCertificate', maxCount: 1 },
    { name: 'registrationCertificate', maxCount: 1 },
  ]),
  cleanupUploads,
  validate(signupDoctorSchema),
  signupDoctor
);
authRouter.post('/login', loginLimiter, validate(loginSchema), login);
authRouter.post('/logout', logout);
authRouter.get('/me', protect, getMe);

export default authRouter;
