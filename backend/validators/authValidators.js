import { z } from 'zod';

const name = z
  .string()
  .trim()
  .min(2, 'Name is required')
  .max(80, 'Name is too long')
  .regex(/^\p{L}[\p{L}\p{M}\s.'-]*$/u, 'Enter a valid name')
  // a full name: at least two words, so "Manvi" alone is refused
  .regex(/\s/, 'Enter your full name');

const email = z.string().trim().toLowerCase().pipe(z.email('Enter a valid email address'));

const password = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(128, 'Password is too long')
  .regex(/[A-Z]/, 'Password must contain a capital letter')
  .regex(/[a-z]/, 'Password must contain a small letter')
  .regex(/\d/, 'Password must contain a number')
  .regex(/[^A-Za-z0-9\s]/, 'Password must contain a symbol, such as @ # $ !');
const phone = z.string().regex(/^\d{10}$/, 'Enter a valid phone number');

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


export const checkEmailSchema = z.object({ email });

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Enter your current password'),
    newPassword: password,
  })
  .refine(data => data.currentPassword !== data.newPassword, {
    message: 'The new password must be different from the current one',
    path: ['newPassword'],
  });

export const resetPasswordSchema = z.object({
  token: z.string().trim().length(64, 'Invalid or expired reset link'),
  password,
});

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Password is required'),
});
