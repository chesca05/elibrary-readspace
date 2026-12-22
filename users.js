import { Router } from 'express';
import { query } from '../db/index.js';
import { requireUser } from '../middleware/auth.js';
import { AppError, asyncHandler } from '../utils/errors.js';

const router = Router();

// Profile of the signed-in user. Guests get 403, no token gets 401.
router.get('/me', requireUser, asyncHandler(async (req, res) => {
  const { rows } = await query('SELECT id, full_name, email, created_at, is_admin FROM users WHERE id = $1', [req.auth.userId]);
  if (!rows[0]) throw new AppError(401, 'UNAUTHORIZED', 'Account no longer exists.');
  const u = rows[0];
  res.json({
    user: {
      id: u.id, fullName: u.full_name, email: u.email, createdAt: u.created_at, isAdmin: Boolean(u.is_admin),
    },
  });
}));

export default router;
