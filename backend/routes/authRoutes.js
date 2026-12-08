import express from 'express'
import { getMe, login, logout, signupDoctor, signupPatient } from '../controllers/authController.js';
import protect from '../middleware/auth.js';
import upload from '../middleware/upload.js';
import validate from '../middleware/validate.js';
import { loginSchema, signupDoctorSchema, signupPatientSchema } from '../validators/authValidators.js';

const authRouter = express.Router();

authRouter.post('/signup/patient', validate(signupPatientSchema), signupPatient);

// upload runs first because multer is what fills req.body for a multipart form
authRouter.post('/signup/doctor',
  upload.fields([
    { name: 'degreeCertificate', maxCount: 1 },
    { name: 'registrationCertificate', maxCount: 1 },
  ]),
  validate(signupDoctorSchema),
  signupDoctor
);
authRouter.post('/login', validate(loginSchema), login);
authRouter.post('/logout', logout);
authRouter.get('/me', protect, getMe);

export default authRouter;
