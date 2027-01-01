import { z } from 'zod';
import { appointmentStatus, dateString, objectId, pageQuery, timeString } from './common.js';

export const bookAppointmentSchema = z.object({
  doctorId: objectId,
  date: dateString,
  startTime: timeString,
  reason: z.string().trim().max(500).optional(),
});

export const updateAppointmentStatusSchema = z.object({
  status: appointmentStatus,
});

export const appointmentListQuerySchema = z.object({
  status: z.enum([...appointmentStatus.options, 'awaiting_payment', 'expired']).optional(),
  upcoming: z.enum(['true', 'false']).optional(),
  ...pageQuery,
});
