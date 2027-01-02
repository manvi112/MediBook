import { ipKeyGenerator, rateLimit } from 'express-rate-limit';

// Counts are kept in memory, so they reset when the server restarts and are not
// shared between instances. Fine for one server; a Redis store would be needed
// if this ever ran on more than one.
const body = (text) => ({ success: false, message: text });

const base = {
  standardHeaders: true,
  legacyHeaders: false,
};

// the password check is the one endpoint worth guessing at, so it gets the
// tightest limit: without this, a password can be brute forced indefinitely
export const loginLimiter = rateLimit({
  ...base,
  windowMs: 15 * 60 * 1000,
  limit: 10,
  message: body('Too many login attempts. Please try again in 15 minutes.'),
});

// stops account spam, and every doctor signup also pushes two files to Cloudinary
export const signupLimiter = rateLimit({
  ...base,
  windowMs: 60 * 60 * 1000,
  limit: 10,
  message: body('Too many signup attempts. Please try again later.'),
});

export const emailCheckLimiter = rateLimit({
  ...base,
  windowMs: 60 * 60 * 1000,
  limit: 30,
  message: body('Too many attempts. Please try again later.'),
});

// every chat message costs real money: one Cohere embedding plus at least one
// Groq completion, so an unlimited endpoint is a way to run up the bill
export const chatLimiter = rateLimit({
  ...base,
  windowMs: 60 * 60 * 1000,
  limit: 40,
  // counted per logged in user rather than per IP, so several people behind one
  // office or college network do not share a single allowance
  keyGenerator: (req) =>
    req.session?.userId ? `user:${req.session.userId}` : ipKeyGenerator(req.ip),
  message: body('You have sent too many messages. Please try again later.'),
});

export const passwordResetLimiter = rateLimit({
  ...base,
  windowMs: 15 * 60 * 1000,
  limit: 5,
  message: body('Too many password reset requests. Please try again later.'),
});

// a generous backstop for everything else, so no single client can hammer the API
export const apiLimiter = rateLimit({
  ...base,
  windowMs: 15 * 60 * 1000,
  limit: 300,
  message: body('Too many requests. Please slow down.'),
});
