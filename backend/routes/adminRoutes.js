import express from 'express';
import protect from '../middleware/auth.js';
import authorize from '../middleware/role.js';
import validate from '../middleware/validate.js';
import { idParams, pageQuerySchema } from '../validators/common.js';
import {
  getPendingDoctors,
  approveDoctor,
  rejectDoctor,
  getAllUsers,
  deleteUser,
  reactivateUser,
  getAllAppointments,
} from '../controllers/adminController.js';

const adminRouter = express.Router();

adminRouter.get('/doctors/pending', protect, authorize('admin'), validate(pageQuerySchema, 'query'), getPendingDoctors);
adminRouter.put('/doctors/:id/approve', protect, authorize('admin'), validate(idParams, 'params'), approveDoctor);
adminRouter.put('/doctors/:id/reject', protect, authorize('admin'), validate(idParams, 'params'), rejectDoctor);
adminRouter.get('/users', protect, authorize('admin'), validate(pageQuerySchema, 'query'), getAllUsers);
adminRouter.delete('/users/:id', protect, authorize('admin'), validate(idParams, 'params'), deleteUser);
adminRouter.put('/users/:id/reactivate', protect, authorize('admin'), validate(idParams, 'params'), reactivateUser);
adminRouter.get('/appointments', protect, authorize('admin'), validate(pageQuerySchema, 'query'), getAllAppointments);

export default adminRouter;
