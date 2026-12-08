import express from 'express';
import protect from '../middleware/auth.js';
import authorize from '../middleware/role.js';
import validate from '../middleware/validate.js';
import { idParams, pageQuerySchema } from '../validators/common.js';
import {
  doctorListQuerySchema,
  slotsQuerySchema,
  updateAvailabilitySchema,
  updateDoctorProfileSchema,
} from '../validators/doctorValidators.js';
import {
  getAllDoctors,
  getAvailableSlots,
  getDoctorById,
  updateAvailability,
  updateDoctorProfile,
  getDoctorProfile,
  getMyPatients,
} from '../controllers/doctorController.js';

const doctorRouter = express.Router();

// the specific paths must stay above '/:id', or 'profile' would be read as an id
doctorRouter.get('/profile', protect, authorize('doctor'), getDoctorProfile);
doctorRouter.patch('/profile', protect, authorize('doctor'), validate(updateDoctorProfileSchema), updateDoctorProfile);
doctorRouter.patch('/profile/availability', protect, authorize('doctor'), validate(updateAvailabilitySchema), updateAvailability);
doctorRouter.get('/patients', protect, authorize('doctor'), validate(pageQuerySchema, 'query'), getMyPatients);
doctorRouter.get('/', validate(doctorListQuerySchema, 'query'), getAllDoctors);
doctorRouter.get('/:id', validate(idParams, 'params'), getDoctorById);
doctorRouter.get('/:id/slots', validate(idParams, 'params'), validate(slotsQuerySchema, 'query'), getAvailableSlots);

export default doctorRouter;
