import { z } from 'zod';
import { REJECTION_REASONS } from '../utils/verification.js';

export const rejectDoctorSchema = z
  .object({
    reason: z.enum(Object.keys(REJECTION_REASONS), { error: 'Pick a reason' }),
    note: z.string().trim().max(300, 'The note can be at most 300 characters').optional(),
  })
  .refine(data => data.reason !== 'other' || (data.note && data.note.length > 0), {
    message: 'Add a note saying what needs fixing',
    path: ['note'],
  });
