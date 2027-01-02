import express from 'express'
import { changePassword, checkEmail, forgotPassword, getMe, login, logout, resetPassword, signupDoctor, signupPatient } from '../controllers/authController.js';
import protect from '../middleware/auth.js';
import validate from '../middleware/validate.js';
import { emailCheckLimiter, loginLimiter, passwordResetLimiter, signupLimiter } from '../middleware/rateLimit.js';
import { changePasswordSchema, checkEmailSchema, forgotPasswordSchema, loginSchema, resetPasswordSchema, signupDoctorSchema, signupPatientSchema } from '../validators/authValidators.js';

const authRouter = express.Router();

authRouter.post('/signup/patient', signupLimiter, validate(signupPatientSchema), signupPatient);

authRouter.post('/signup/doctor', signupLimiter, validate(signupDoctorSchema), signupDoctor);
authRouter.post('/login', loginLimiter, validate(loginSchema), login);
authRouter.post('/logout', logout);

// both are public: someone who cannot log in cannot be asked to log in first
authRouter.post('/forgot-password', passwordResetLimiter, validate(forgotPasswordSchema), forgotPassword);
authRouter.post('/reset-password', passwordResetLimiter, validate(resetPasswordSchema), resetPassword);
authRouter.get('/me', protect, getMe);

authRouter.post('/check-email', emailCheckLimiter, validate(checkEmailSchema), checkEmail);

authRouter.patch('/password', protect, passwordResetLimiter, validate(changePasswordSchema), changePassword);

export default authRouter;
