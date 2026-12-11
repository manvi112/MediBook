import { z } from 'zod';

const name = z.string().trim().min(2, 'Name is required').max(80, 'Name is too long');
const email = z.email('Invalid email');
const password = z.string().min(8, 'Password must be at least 8 characters').max(128);
const phone = z.string().regex(/^\d{10}$/, 'Phone number must be exactly 10 digits');

export const signupPatientSchema = z.object({ name, email, password, phone });

export const signupDoctorSchema = z.object({
  name,
  email,
  password,
  phone,
  specialization: z.string().trim().min(2, 'Specialization is required').max(80),
  city: z.string().trim().min(2, 'City is required').max(80),
  nmcRegistrationNumber: z.string().trim().min(3).max(40).optional(),
});

export const forgotPasswordSchema = z.object({ email });

export const resetPasswordSchema = z.object({
  token: z.string().trim().length(64, 'Invalid or expired reset link'),
  password,
});

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Password is required'),
});
