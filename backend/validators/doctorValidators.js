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
    bio: z.string().trim().max(200, 'About you can be at most 200 characters').optional(),
    city: z.string().trim().min(2).max(80).optional(),
    clinicAddress: z.string().trim().max(300).optional(),
    isOnline: z.boolean().optional(),
    autoConfirm: z.boolean().optional(),
    phone: z.string().regex(/^\d{10}$/, 'Enter a valid phone number').optional(),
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

// Two shifts on the same day must not overlap. Overlapping blocks would generate
// slots that collide in real time, so two patients could book appointments that
// run into each other. Blocks that merely touch (11:00 after 09:00-11:00) are fine.
const hasOverlap = (shifts) => {
  const byDay = new Map();
  for (const shift of shifts) {
    if (!byDay.has(shift.day)) byDay.set(shift.day, []);
    byDay.get(shift.day).push(shift);
  }

  for (const dayShifts of byDay.values()) {
    const sorted = [...dayShifts].sort((a, b) => a.startTime.localeCompare(b.startTime));
    for (let i = 1; i < sorted.length; i += 1) {
      if (sorted[i].startTime < sorted[i - 1].endTime) return true;
    }
  }

  return false;
};

export const updateAvailabilitySchema = z
  .object({
    weeklyAvailability: z
      .array(shiftSchema)
      .max(21, 'Too many shifts')
      .describe('one entry per working block; several per day are allowed'),
  })
  .refine(data => !hasOverlap(data.weeklyAvailability), {
    message: 'Two shifts on the same day cannot overlap',
    path: ['weeklyAvailability'],
  });

const timeOffEntrySchema = z
  .object({
    startDate: dateString,
    endDate: dateString,
    allDay: z.boolean().default(true),
    startTime: timeString.optional(),
    endTime: timeString.optional(),
    reason: z.string().trim().max(120).optional(),
  })
  .refine(entry => entry.startDate <= entry.endDate, {
    message: 'The end date cannot be before the start date',
    path: ['endDate'],
  })
  .refine(entry => entry.allDay || (entry.startTime && entry.endTime), {
    message: 'Give a start and end time, or mark it as a whole day',
    path: ['startTime'],
  })
  .refine(entry => entry.allDay || entry.startTime < entry.endTime, {
    message: 'The end time must be after the start time',
    path: ['endTime'],
  });

export const updateTimeOffSchema = z.object({
  timeOff: z.array(timeOffEntrySchema).max(60, 'Too many time off periods'),
});

export const timeOffConflictsQuerySchema = z
  .object({
    startDate: dateString,
    endDate: dateString,
    allDay: z.enum(['true', 'false']).default('true'),
    startTime: timeString.optional(),
    endTime: timeString.optional(),
  })
  .refine(q => q.startDate <= q.endDate, {
    message: 'The end date cannot be before the start date',
    path: ['endDate'],
  });

export const doctorListQuerySchema = z.object({
  specialization: z.string().trim().min(1).max(80).optional(),
  city: z.string().trim().min(1).max(80).optional(),
  name: z.string().trim().min(1).max(80).optional(),
  ...pageQuery,
});

export const slotsQuerySchema = z.object({ date: dateString });

export const submitVerificationSchema = z.object({
  specialization: z.string().trim().min(2, 'Specialization is required').max(80),
  qualification: z.string().trim().max(200).optional(),
  experienceYears: z.preprocess(
    value => (value === '' || value === undefined ? undefined : Number(value)),
    z
      .number({ error: 'Years of experience is required' })
      .int('Use whole years')
      .min(0, 'Years of experience cannot be negative')
      .max(70, 'Enter at most 70 years'),
  ),
  city: z.string().trim().min(2, 'City is required').max(80),
  clinicAddress: z.string().trim().min(5, 'Clinic address is required').max(300, 'Clinic address is too long'),
  nmcRegistrationNumber: z
    .string()
    .trim()
    .min(3, 'Registration number is required')
    .max(40, 'Registration number is too long'),
});

