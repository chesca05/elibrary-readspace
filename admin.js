import { Router } from 'express';
import { z } from 'zod';
import { query } from '../db/index.js';
import { requireAdmin } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { AppError, asyncHandler } from '../utils/errors.js';
import { mapBook } from '../ai/tools.js';

const router = Router();
router.use(requireAdmin);

const bookSchema = z.object({
  title: z.string().trim().min(1).max(255),
  author: z.string().trim().min(1).max(255),
  category: z.string().trim().min(1).max(100),
  description: z.string().trim().max(5000).optional().nullable(),
  coverUrl: z.string().trim().url().max(1000).optional().nullable().or(z.literal('')),
  resourceUrl: z.string().trim().url().max(1000).optional().nullable().or(z.literal('')),
  publishedYear: z.number().int().min(1).max(2100).optional().nullable(),
  publisher: z.string().trim().max(255).optional().nullable(),
  isbn: z.string().trim().max(32).optional().nullable(),
  licenseNote: z.string().trim().max(255).optional().nullable(),
});

router.get('/stats', asyncHandler(async (_req, res) => {
  const books = await query('SELECT COUNT(*)::int AS n FROM books');
  const users = await query('SELECT COUNT(*)::int AS n FROM users');
  const downloads = await query('SELECT COUNT(*)::int AS n FROM downloads');
  const top = await query(
    `SELECT b.id, b.title, b.author, COUNT(d.id)::int AS downloads
       FROM books b LEFT JOIN downloads d ON d.book_id = b.id
      GROUP BY b.id
      ORDER BY downloads DESC, b.title
      LIMIT 10`,
  );
  res.json({
    books: books.rows[0].n,
    users: users.rows[0].n,
    downloads: downloads.rows[0].n,
    topDownloads: top.rows,
  });
}));

router.get('/books', asyncHandler(async (_req, res) => {
  const { rows } = await query('SELECT * FROM books ORDER BY title');
  res.json({ books: rows.map(mapBook) });
}));

router.post('/books', validate(bookSchema), asyncHandler(async (req, res) => {
  const b = req.body;
  try {
    const { rows } = await query(
      `INSERT INTO books (title, author, category, description, cover_url, resource_url, published_year, publisher, isbn, license_note)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
       RETURNING *`,
      [b.title, b.author, b.category, b.description || null, b.coverUrl || null, b.resourceUrl || null,
        b.publishedYear || null, b.publisher || null, b.isbn || null, b.licenseNote || null],
    );
    res.status(201).json({ book: mapBook(rows[0]) });
  } catch (e) {
    if (e.code === '23505') throw new AppError(409, 'DUPLICATE', 'A book with this title and author already exists.');
    throw e;
  }
}));

router.patch('/books/:id', validate(bookSchema.partial()), asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const b = req.body;
  const { rows } = await query(
    `UPDATE books SET
        title = COALESCE($2, title),
        author = COALESCE($3, author),
        category = COALESCE($4, category),
        description = COALESCE($5, description),
        cover_url = COALESCE($6, cover_url),
        resource_url = COALESCE($7, resource_url),
        published_year = COALESCE($8, published_year),
        publisher = COALESCE($9, publisher),
        isbn = COALESCE($10, isbn),
        license_note = COALESCE($11, license_note)
      WHERE id = $1
      RETURNING *`,
    [id, b.title ?? null, b.author ?? null, b.category ?? null, b.description ?? null,
      b.coverUrl ?? null, b.resourceUrl ?? null, b.publishedYear ?? null, b.publisher ?? null,
      b.isbn ?? null, b.licenseNote ?? null],
  );
  if (!rows[0]) throw new AppError(404, 'NOT_FOUND', 'Book not found.');
  res.json({ book: mapBook(rows[0]) });
}));

router.delete('/books/:id', asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const { rowCount } = await query('DELETE FROM books WHERE id = $1', [id]);
  if (!rowCount) throw new AppError(404, 'NOT_FOUND', 'Book not found.');
  res.json({ message: 'Book deleted.' });
}));

export default router;
