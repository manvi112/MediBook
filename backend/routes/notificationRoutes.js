import express from 'express';
import protect from '../middleware/auth.js';
import validate from '../middleware/validate.js';
import { idParams, pageQuerySchema } from '../validators/common.js';
import { getNotifications, markAllAsRead, markAsRead } from '../controllers/notificationController.js';

const notificationRouter = express.Router();

notificationRouter.get('/', protect, validate(pageQuerySchema, 'query'), getNotifications);
notificationRouter.patch('/read-all', protect, markAllAsRead);
notificationRouter.patch('/:id/read', protect, validate(idParams, 'params'), markAsRead);

export default notificationRouter;
