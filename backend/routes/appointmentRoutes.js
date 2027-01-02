import express from 'express';
import protect from '../middleware/auth.js';
import authorize from '../middleware/role.js';
import validate from '../middleware/validate.js';
import requireApprovedDoctor from '../middleware/approvedDoctor.js';
import { idParams } from '../validators/common.js';
import {
  appointmentListQuerySchema,
  bookAppointmentSchema,
  updateAppointmentStatusSchema,
} from '../validators/appointmentValidators.js';
import {
  bookAppointment,
  getPatientAppointments,
  getDoctorAppointments,
  updateAppointmentStatus,
} from '../controllers/appointmentController.js';

const appointmentRouter = express.Router();

appointmentRouter.post('/', protect, authorize('patient'), validate(bookAppointmentSchema), bookAppointment);
appointmentRouter.get('/patient', protect, authorize('patient'), validate(appointmentListQuerySchema, 'query'), getPatientAppointments);
appointmentRouter.get('/doctor', protect, authorize('doctor'), requireApprovedDoctor, validate(appointmentListQuerySchema, 'query'), getDoctorAppointments);
appointmentRouter.patch('/:id/status',
  protect,
  authorize('patient', 'doctor'),
  requireApprovedDoctor,
  validate(idParams, 'params'),
  validate(updateAppointmentStatusSchema),
  updateAppointmentStatus
);

export default appointmentRouter;
