import express from 'express';
import protect from '../middleware/auth.js';
import authorize from '../middleware/role.js';
import validate from '../middleware/validate.js';
import upload from '../middleware/upload.js';
import cleanupUploads from '../middleware/cleanupUploads.js';
import requireApprovedDoctor from '../middleware/approvedDoctor.js';
import { z } from 'zod';
import { documentField, idParams, pageQuerySchema } from '../validators/common.js';
import {
  doctorListQuerySchema,
  slotsQuerySchema,
  timeOffConflictsQuerySchema,
  updateAvailabilitySchema,
  submitVerificationSchema,
  updateDoctorProfileSchema,
  updateTimeOffSchema,
} from '../validators/doctorValidators.js';
import {
  getAllDoctors,
  getAvailableSlots,
  getDoctorById,
  getTimeOffConflicts,
  updateAvailability,
  updateDoctorProfile,
  updateTimeOff,
  getDoctorProfile,
  getMyPatients,
  submitVerification,
  getMyDocumentLink,
} from '../controllers/doctorController.js';

const doctorRouter = express.Router();

// the specific paths must stay above '/:id', or 'profile' would be read as an id
doctorRouter.get('/profile', protect, authorize('doctor'), getDoctorProfile);
doctorRouter.patch('/profile', protect, authorize('doctor'), validate(updateDoctorProfileSchema), updateDoctorProfile);
doctorRouter.post('/verification',
  protect,
  authorize('doctor'),
  upload.fields([
    { name: 'photo', maxCount: 1 },
    { name: 'degreeCertificate', maxCount: 1 },
    { name: 'registrationCertificate', maxCount: 1 },
  ]),
  cleanupUploads,
  validate(submitVerificationSchema),
  submitVerification
);
// a 10-minute link to one of their own (private) certificates
doctorRouter.get('/verification/documents/:field', protect, authorize('doctor'),
  validate(z.object({ field: documentField }), 'params'), getMyDocumentLink);
doctorRouter.patch('/profile/availability', protect, authorize('doctor'), requireApprovedDoctor, validate(updateAvailabilitySchema), updateAvailability);
doctorRouter.get('/profile/time-off/conflicts', protect, authorize('doctor'), requireApprovedDoctor, validate(timeOffConflictsQuerySchema, 'query'), getTimeOffConflicts);
doctorRouter.patch('/profile/time-off', protect, authorize('doctor'), requireApprovedDoctor, validate(updateTimeOffSchema), updateTimeOff);
doctorRouter.get('/patients', protect, authorize('doctor'), requireApprovedDoctor, validate(pageQuerySchema, 'query'), getMyPatients);
doctorRouter.get('/', validate(doctorListQuerySchema, 'query'), getAllDoctors);
doctorRouter.get('/:id', validate(idParams, 'params'), getDoctorById);
doctorRouter.get('/:id/slots', validate(idParams, 'params'), validate(slotsQuerySchema, 'query'), getAvailableSlots);

export default doctorRouter;
