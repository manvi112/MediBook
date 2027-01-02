import express from 'express';
import protect from '../middleware/auth.js';
import authorize from '../middleware/role.js';
import validate from '../middleware/validate.js';
import requireApprovedDoctor from '../middleware/approvedDoctor.js';
import { idParams } from '../validators/common.js';
import { verifyPaymentSchema } from '../validators/paymentValidators.js';
import {
  getPaymentOrder,
  listRefunds,
  markPaidAtClinic,
  sendRefund,
  verifyPayment,
} from '../controllers/paymentController.js';

const paymentRouter = express.Router();

paymentRouter.post('/appointments/:id/order', protect, authorize('patient'), validate(idParams, 'params'), getPaymentOrder);
paymentRouter.post('/verify', protect, authorize('patient'), validate(verifyPaymentSchema), verifyPayment);
paymentRouter.patch('/appointments/:id/clinic', protect, authorize('doctor'), requireApprovedDoctor, validate(idParams, 'params'), markPaidAtClinic);

paymentRouter.get('/refunds', protect, authorize('doctor'), requireApprovedDoctor, listRefunds);
paymentRouter.post('/appointments/:id/refund', protect, authorize('doctor'), requireApprovedDoctor, validate(idParams, 'params'), sendRefund);

export default paymentRouter;
