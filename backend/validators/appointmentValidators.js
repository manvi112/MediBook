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
  status: appointmentStatus.optional(),
  upcoming: z.enum(['true', 'false']).optional(),
  ...pageQuery,
});
