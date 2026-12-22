import { Router } from 'express';
import { query } from '../db/index.js';
import { requireAuth } from '../middleware/auth.js';
import { AppError, asyncHandler } from '../utils/errors.js';
import { mapBook } from '../ai/tools.js';

const router = Router();

router.get('/', requireAuth, asyncHandler(async (req, res) => {
  const q = String(req.query.q || '').trim();
  const category = String(req.query.category || '').trim();
  const author = String(req.query.author || '').trim();
  const clauses = [];
  const params = [];
  if (q) {
    params.push(`%${q}%`);
    clauses.push(`(title ILIKE $${params.length} OR author ILIKE $${params.length} OR category ILIKE $${params.length})`);
  }
  if (category && category.toLowerCase() !== 'all') {
    params.push(category);
    clauses.push(`category ILIKE $${params.length}`);
  }
  if (author) {
    params.push(`%${author}%`);
    clauses.push(`author ILIKE $${params.length}`);
  }
  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  const { rows } = await query(
    `SELECT id, title, author, category, description, cover_url, resource_url,
            published_year, publisher, isbn, license_note
       FROM books ${where} ORDER BY title`,
    params,
  );
  const books = rows.map(mapBook);
  const categories = [...new Set((await query('SELECT DISTINCT category FROM books ORDER BY category')).rows.map((r) => r.category))];
  res.json({ books, categories });
}));

router.get('/:id', requireAuth, asyncHandler(async (req, res) => {
  const { rows } = await query(
    `SELECT id, title, author, category, description, cover_url, resource_url,
            published_year, publisher, isbn, license_note
       FROM books WHERE id = $1`,
    [Number(req.params.id)],
  );
  if (!rows[0]) throw new AppError(404, 'NOT_FOUND', 'Book not found.');
  res.json({ book: mapBook(rows[0]) });
}));

export default router;
