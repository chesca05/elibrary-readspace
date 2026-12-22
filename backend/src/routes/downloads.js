import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { config } from '../config.js';
import { query } from '../db/index.js';
import { requireAuth } from '../middleware/auth.js';
import { AppError, asyncHandler } from '../utils/errors.js';

const router = Router();
router.use(rateLimit({
  windowMs: 60 * 1000,
  limit: Number(process.env.DOWNLOAD_RATE_LIMIT_MAX) || 40,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, _res, next) => next(new AppError(429, 'RATE_LIMITED', 'Too many download requests. Please wait a moment.')),
}));
router.use(requireAuth);

function limits(auth) {
  if (auth.role === 'guest') return { limit: config.guestDownloadLimit, guestId: auth.guestId, userId: null };
  return { limit: config.userDownloadLimit, guestId: null, userId: auth.userId };
}

async function usage(auth) {
  const { limit, guestId, userId } = limits(auth);
  const { rows } = userId
    ? await query('SELECT COUNT(*)::int AS n FROM downloads WHERE user_id = $1', [userId])
    : await query('SELECT COUNT(*)::int AS n FROM downloads WHERE guest_id = $1', [guestId]);
  const used = rows[0].n;
  return { used, limit, remaining: Math.max(0, limit - used), role: auth.role };
}

router.get('/status', asyncHandler(async (req, res) => {
  res.json(await usage(req.auth));
}));

router.post('/:bookId', asyncHandler(async (req, res) => {
  const bookId = Number(req.params.bookId);
  const { rows } = await query(
    'SELECT id, title, resource_url, license_note FROM books WHERE id = $1',
    [bookId],
  );
  const book = rows[0];
  if (!book) throw new AppError(404, 'NOT_FOUND', 'That book is not in the catalog.');
  if (!book.resource_url) {
    throw new AppError(403, 'NO_DOWNLOAD', 'No authorized download is available for this title.');
  }

  const stats = await usage(req.auth);
  if (stats.remaining <= 0) {
    throw new AppError(
      403,
      'DOWNLOAD_LIMIT',
      req.auth.role === 'guest'
        ? 'Guest Mode allows 5 downloads per session. Sign in for a 10-download account allowance.'
        : 'You have used all 10 downloads for this account.',
    );
  }

  const { userId, guestId } = limits(req.auth);
  await query(
    'INSERT INTO downloads (user_id, guest_id, book_id) VALUES ($1, $2, $3)',
    [userId, guestId, book.id],
  );
  const after = await usage(req.auth);
  res.json({
    downloadUrl: book.resource_url,
    title: book.title,
    licenseNote: book.license_note,
    ...after,
  });
}));

export default router;
