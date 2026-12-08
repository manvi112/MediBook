import { z } from 'zod';
import { dateString, pageQuery, timeString } from './common.js';

// This schema is now the whitelist of fields a doctor may change:
// anything not listed here (isApproved, for example) is stripped before
// it ever reaches the database.
export const updateDoctorProfileSchema = z
  .object({
    specialization: z.string().trim().min(2).max(80).optional(),
    qualification: z.string().trim().max(200).optional(),
    experienceYears: z.coerce.number().int().min(0).max(70).optional(),
    consultationFee: z.coerce.number().min(0).max(100000).optional(),
    bio: z.string().trim().max(1000).optional(),
    city: z.string().trim().min(2).max(80).optional(),
    clinicAddress: z.string().trim().max(300).optional(),
    isOnline: z.boolean().optional(),
    phone: z.string().regex(/^\d{10}$/, 'Phone number must be exactly 10 digits').optional(),
  })
  .refine(data => Object.keys(data).length > 0, { message: 'No valid fields to update' });

// One working block in a doctor's week. A day may have several.
const shiftSchema = z
  .object({
    day: z.enum([
      'Monday',
      'Tuesday',
      'Wednesday',
      'Thursday',
      'Friday',
      'Saturday',
      'Sunday',
    ]),
    startTime: timeString,
    endTime: timeString,
    slotDurationMinutes: z.coerce
      .number()
      .int()
      .min(5, 'Slot duration must be at least 5 minutes')
      .max(240, 'Slot duration cannot be longer than 4 hours')
      .default(30),
  })
  .refine(shift => shift.startTime < shift.endTime, {
    message: 'startTime must be before endTime',
    path: ['endTime'],
  });

export const updateAvailabilitySchema = z.object({
  weeklyAvailability: z
    .array(shiftSchema)
    .max(21, 'Too many shifts')
    .describe('one entry per working block; several per day are allowed'),
});

export const doctorListQuerySchema = z.object({
  specialization: z.string().trim().min(1).max(80).optional(),
  city: z.string().trim().min(1).max(80).optional(),
  name: z.string().trim().min(1).max(80).optional(),
  ...pageQuery,
});

export const slotsQuerySchema = z.object({ date: dateString });
