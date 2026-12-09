import express from 'express';
import protect from '../middleware/auth.js';
import validate from '../middleware/validate.js';
import { chatLimiter } from '../middleware/rateLimit.js';
import { chatSchema } from '../validators/chatValidators.js';
import { chat } from '../controllers/chatController.js';

const chatRouter = express.Router();

// chatLimiter goes after protect so it can count per logged in user
chatRouter.post('/', protect, chatLimiter, validate(chatSchema), chat);

export default chatRouter;
