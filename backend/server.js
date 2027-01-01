import express from 'express';
import cors from 'cors';
import 'dotenv/config';
import session from 'express-session';
import helmet from 'helmet';
import morgan from 'morgan';
import connectDB from './config/mongodb.js';
import getSessionConfig from './config/session.js';
import './config/cloudinary.js';
import authRouter from './routes/authRoutes.js';
import { apiLimiter } from './middleware/rateLimit.js';
import errorHandler from './middleware/errorHandler.js'
import notFound from './middleware/notFound.js'
import doctorRouter from './routes/doctorRoutes.js';
import appointmentRouter from './routes/appointmentRoutes.js';
import adminRouter from './routes/adminRoutes.js';
import patientRouter from './routes/patientRoutes.js';
import notificationRouter from './routes/notificationRoutes.js';
import chatRouter from './routes/chatRoutes.js';
import paymentRouter from './routes/paymentRoutes.js';
import { razorpayWebhook } from './controllers/paymentController.js';


const app = express();
const PORT = process.env.PORT || 4000;

if (process.env.NODE_ENV === 'production') {
  app.set('trust proxy', 1);
}

// awaited, so the database (and the session store that shares its connection)
// is ready before the server accepts a single request
await connectDB();

app.use(helmet());
app.use(cors({
  origin: process.env.CLIENT_URL,
  credentials: true,
}));
app.post('/api/payments/webhook', express.raw({ type: 'application/json', limit: '1mb' }), razorpayWebhook);

app.use(express.json());

if (process.env.NODE_ENV !== 'production') {
  app.use(morgan('dev'));
}

app.use(session(getSessionConfig()));
app.use('/api', apiLimiter);

app.use('/api/auth', authRouter);
app.use('/api/doctors', doctorRouter);
app.use('/api/patient', patientRouter);
app.use('/api/appointments', appointmentRouter);
app.use('/api/admin', adminRouter);
app.use('/api/notifications', notificationRouter);
app.use('/api/chat', chatRouter);
app.use('/api/payments', paymentRouter);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.use(notFound);
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});