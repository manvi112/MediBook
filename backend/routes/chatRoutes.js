import express from 'express';
import protect from '../middleware/auth.js';
import validate from '../middleware/validate.js';
import { chatSchema } from '../validators/chatValidators.js';
import { chat } from '../controllers/chatController.js';

const chatRouter = express.Router();

chatRouter.post('/', protect, validate(chatSchema), chat);

export default chatRouter;
