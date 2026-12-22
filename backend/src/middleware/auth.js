import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { query } from '../db/index.js';
import { AppError, asyncHandler } from '../utils/errors.js';

// Reads "Authorization: Bearer <token>" and sets req.auth:
//   { role: 'user',  userId, sessionId }   registered user
//   { role: 'guest', guestId }             guest (no account)
export const requireAuth = asyncHandler(async (req, _res, next) => {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) throw new AppError(401, 'UNAUTHORIZED', 'Authentication required.');

  let payload;
  try {
    payload = jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'] });
  } catch {
    throw new AppError(401, 'UNAUTHORIZED', 'Your session is invalid or has expired. Please sign in again.');
  }

  if (payload.role === 'guest') {
    req.auth = { role: 'guest', guestId: payload.sub };
    return next();
  }

  // Registered user: the session must still exist (deleted on logout).
  const { rows } = await query(
    'SELECT 1 FROM sessions WHERE id = $1 AND user_id = $2 AND expires_at > now()',
    [payload.sid, Number(payload.sub)]
  );
  if (rows.length === 0) throw new AppError(401, 'UNAUTHORIZED', 'Your session is invalid or has expired. Please sign in again.');
  req.auth = { role: 'user', userId: Number(payload.sub), sessionId: payload.sid };
  next();
});

// Same as requireAuth but refuses guests (profile, logout).
export const requireUser = [
  requireAuth,
  (req, _res, next) => {
    if (req.auth.role !== 'user') {
      return next(new AppError(403, 'FORBIDDEN', 'This action needs a registered account. Please sign in.'));
    }
    next();
  },
];

export const requireAdmin = [
  ...requireUser,
  asyncHandler(async (req, _res, next) => {
    const { rows } = await query('SELECT is_admin FROM users WHERE id = $1', [req.auth.userId]);
    if (!rows[0]?.is_admin) {
      throw new AppError(403, 'FORBIDDEN', 'Administrator access is required.');
    }
    next();
  }),
];
