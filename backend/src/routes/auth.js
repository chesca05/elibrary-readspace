import { Router } from 'express';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { randomUUID } from 'node:crypto';
import rateLimit from 'express-rate-limit';
import { config } from '../config.js';
import { query } from '../db/index.js';
import { validate } from '../middleware/validate.js';
import { requireUser } from '../middleware/auth.js';
import { AppError, asyncHandler } from '../utils/errors.js';

const router = Router();

// Slows down password-guessing. Applies to all /api/auth routes.
router.use(rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: config.authRateLimitMax,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, _res, next) =>
    next(new AppError(429, 'RATE_LIMITED', 'Too many attempts. Please wait a few minutes and try again.')),
}));

const registerSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name must be at least 2 characters.').max(100, 'Full name is too long.'),
  email: z.string().trim().toLowerCase().max(254, 'Email is too long.').email('Please enter a valid email address.'),
  password: z.string().min(8, 'Password must be at least 8 characters.').max(72, 'Password must be 72 characters or fewer.'),
  confirmPassword: z.string().min(1, 'Please confirm your password.'),
}).refine((d) => d.password === d.confirmPassword, {
  path: ['confirmPassword'],
  message: 'Passwords do not match.',
});

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Please enter a valid email address.'),
  password: z.string().min(1, 'Password is required.'),
});

const publicUser = (u) => ({
  id: u.id,
  fullName: u.full_name,
  email: u.email,
  createdAt: u.created_at,
  isAdmin: Boolean(u.is_admin),
});

// A fake hash so "unknown email" takes as long as "wrong password" (prevents timing clues).
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', config.bcryptRounds);

router.post('/register', validate(registerSchema), asyncHandler(async (req, res) => {
  const { fullName, email, password } = req.body;
  const taken = await query('SELECT 1 FROM users WHERE lower(email) = $1', [email]);
  if (taken.rows.length) {
    throw new AppError(409, 'EMAIL_TAKEN', 'An account with this email already exists.', { email: 'This email is already registered.' });
  }
  const hash = await bcrypt.hash(password, config.bcryptRounds);
  try {
    const { rows } = await query(
      'INSERT INTO users (full_name, email, password_hash) VALUES ($1, $2, $3) RETURNING id, full_name, email, created_at, is_admin',
      [fullName, email, hash]
    );
    res.status(201).json({ message: 'Account created successfully. You can now sign in.', user: publicUser(rows[0]) });
  } catch (e) {
    // Two people registering the same email at the same moment: the unique index catches it.
    if (e.code === '23505') {
      throw new AppError(409, 'EMAIL_TAKEN', 'An account with this email already exists.', { email: 'This email is already registered.' });
    }
    throw e;
  }
}));

router.post('/login', validate(loginSchema), asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const { rows } = await query(
    'SELECT id, full_name, email, password_hash, created_at, is_admin FROM users WHERE lower(email) = $1', [email]
  );
  const user = rows[0];
  const ok = await bcrypt.compare(password, user ? user.password_hash : DUMMY_HASH);
  if (!user || !ok) throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password.');

  await query('DELETE FROM sessions WHERE expires_at < now()'); // housekeeping
  const sessionId = randomUUID();
  const expiresAt = new Date(Date.now() + config.sessionDays * 86400 * 1000);
  await query('INSERT INTO sessions (id, user_id, expires_at) VALUES ($1, $2, $3::timestamptz)', [sessionId, user.id, expiresAt.toISOString()]);

  const token = jwt.sign({ role: 'user', sid: sessionId }, config.jwtSecret, {
    algorithm: 'HS256', subject: String(user.id), expiresIn: `${config.sessionDays}d`,
  });
  res.json({ token, mode: 'user', expiresAt: expiresAt.toISOString(), user: publicUser(user) });
}));

// Guest access: no account, no database row. Just a short-lived signed token.
router.post('/guest', (_req, res) => {
  const guestId = `guest:${randomUUID()}`;
  const token = jwt.sign({ role: 'guest' }, config.jwtSecret, {
    algorithm: 'HS256', subject: guestId, expiresIn: `${config.guestHours}h`,
  });
  res.json({ token, mode: 'guest', user: { fullName: 'Guest', role: 'guest' } });
});

router.post('/logout', requireUser, asyncHandler(async (req, res) => {
  await query('DELETE FROM sessions WHERE id = $1', [req.auth.sessionId]);
  res.json({ message: 'Signed out successfully.' });
}));

export default router;
