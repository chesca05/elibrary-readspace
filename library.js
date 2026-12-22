import { Router } from 'express';
import { z } from 'zod';
import { query } from '../db/index.js';
import { requireUser } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { AppError, asyncHandler } from '../utils/errors.js';
import { mapBook } from '../ai/tools.js';

const router = Router();
router.use(requireUser);

const addSchema = z.object({
  bookId: z.number().int().positive(),
  favorite: z.boolean().optional(),
});

router.get('/', asyncHandler(async (req, res) => {
  const { rows } = await query(
    `SELECT b.*, ul.is_favorite, ul.added_at
       FROM user_library ul JOIN books b ON b.id = ul.book_id
      WHERE ul.user_id = $1
      ORDER BY ul.added_at DESC`,
    [req.auth.userId],
  );
  res.json({
    books: rows.map((r) => ({ ...mapBook(r), favorite: r.is_favorite, addedAt: r.added_at })),
  });
}));

router.post('/', validate(addSchema), asyncHandler(async (req, res) => {
  const { bookId, favorite } = req.body;
  const exists = await query('SELECT id FROM books WHERE id = $1', [bookId]);
  if (!exists.rows.length) throw new AppError(404, 'NOT_FOUND', 'That book is not in the catalog.');
  await query(
    `INSERT INTO user_library (user_id, book_id, is_favorite)
     VALUES ($1, $2, $3)
     ON CONFLICT (user_id, book_id) DO UPDATE SET is_favorite = COALESCE($3, user_library.is_favorite)`,
    [req.auth.userId, bookId, favorite ?? false],
  );
  res.status(201).json({ message: 'Saved to My Library.' });
}));

router.patch('/:bookId', asyncHandler(async (req, res) => {
  const bookId = Number(req.params.bookId);
  const favorite = Boolean(req.body?.favorite);
  const { rowCount } = await query(
    'UPDATE user_library SET is_favorite = $3 WHERE user_id = $1 AND book_id = $2',
    [req.auth.userId, bookId, favorite],
  );
  if (!rowCount) throw new AppError(404, 'NOT_FOUND', 'That book is not in My Library.');
  res.json({ message: favorite ? 'Marked as favorite.' : 'Removed from favorites.' });
}));

router.delete('/:bookId', asyncHandler(async (req, res) => {
  const bookId = Number(req.params.bookId);
  const { rowCount } = await query(
    'DELETE FROM user_library WHERE user_id = $1 AND book_id = $2',
    [req.auth.userId, bookId],
  );
  if (!rowCount) throw new AppError(404, 'NOT_FOUND', 'That book is not in My Library.');
  res.json({ message: 'Removed from My Library.' });
}));

export default router;
