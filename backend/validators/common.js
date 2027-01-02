import { z } from 'zod';


export const objectId = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, 'Invalid id');

export const idParams = z.object({ id: objectId });

export const timeString = z
  .string({ error: 'Time is required, in HH:MM format' })
  .regex(/^([01]\d|2[0-3]):([0-5]\d)$/, 'Time must be in HH:MM format, e.g. 09:30');

export const dateString = z
  .string({ error: 'Date is required, in YYYY-MM-DD format' })
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format')
  .refine(value => !Number.isNaN(new Date(value).getTime()), { message: 'Invalid date' });

export const appointmentStatus = z.enum(['pending', 'confirmed', 'cancelled', 'completed']);

// page/limit are accepted on every list endpoint; getPagination() clamps them.
export const pageQuery = {
  page: z.string().regex(/^\d+$/, 'page must be a number').optional(),
  limit: z.string().regex(/^\d+$/, 'limit must be a number').optional(),
};

export const adminUserListQuerySchema = z.object({
  role: z.enum(['patient', 'doctor']).optional(),
  ...pageQuery,
});

// for list endpoints whose only query params are page/limit
export const pageQuerySchema = z.object({ ...pageQuery });

export const documentField = z.enum(['degreeCertificate', 'registrationCertificate'], {
  error: 'Unknown document',
});
