import express from 'express';
import protect from '../middleware/auth.js';
import authorize from '../middleware/role.js';
import validate from '../middleware/validate.js';
import { chatLimiter } from '../middleware/rateLimit.js';
import { chatSchema } from '../validators/chatValidators.js';
import { chat } from '../controllers/chatController.js';

const chatRouter = express.Router();

chatRouter.post('/', protect, authorize('patient', 'doctor'), chatLimiter, validate(chatSchema), chat);

export default chatRouter;
