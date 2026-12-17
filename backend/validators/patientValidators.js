import { z } from 'zod';

export const updatePatientProfileSchema = z
  .object({
    age: z.coerce.number().int().min(0).max(120).optional(),
    gender: z.enum(['female', 'male', 'other', 'undisclosed']).optional(),
    bloodGroup: z.enum(['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']).optional(),
    allergies: z.array(z.string().trim().min(1).max(100)).max(50).optional(),
    existingConditions: z.array(z.string().trim().min(1).max(100)).max(50).optional(),
    emergencyContact: z
      .object({
        name: z.string().trim().max(80).optional(),
        phone: z.string().regex(/^\d{10}$/, 'Phone number must be exactly 10 digits').optional(),
        relation: z.string().trim().max(40).optional(),
      })
      .optional(),
    phone: z.string().regex(/^\d{10}$/, 'Phone number must be exactly 10 digits').optional(),
  })
  .refine(data => Object.keys(data).length > 0, { message: 'No valid fields to update' });
