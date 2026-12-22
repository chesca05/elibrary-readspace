import { Router } from 'express';
import { z } from 'zod';
import rateLimit from 'express-rate-limit';
import { query } from '../db/index.js';
import { requireAuth, requireUser } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { AppError, asyncHandler } from '../utils/errors.js';
import { runAssistant } from '../ai/agent.js';
import { getBookDetails } from '../ai/tools.js';

const router = Router();

router.use(rateLimit({
  windowMs: 60 * 1000,
  limit: Number(process.env.AI_RATE_LIMIT_MAX) || 30,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, _res, next) => next(new AppError(429, 'RATE_LIMITED', 'Too many assistant requests. Please wait a moment.')),
}));

const chatSchema = z.object({
  messages: z.array(z.object({
    role: z.enum(['user', 'assistant']),
    content: z.string().trim().min(1).max(2000),
  })).min(1).max(20),
  lastBookIds: z.array(z.number().int().positive()).max(8).optional(),
});

router.post('/chat', requireAuth, validate(chatSchema), asyncHandler(async (req, res) => {
  const result = await runAssistant({
    messages: req.body.messages,
    lastBookIds: req.body.lastBookIds || [],
    userId: req.auth.role === 'user' ? req.auth.userId : null,
    isGuest: req.auth.role === 'guest',
  });
  res.json(result);
}));

router.post('/actions/:id/confirm', requireUser, asyncHandler(async (req, res) => {
  const { rows } = await query(
    `SELECT id, book_id FROM ai_pending_actions
      WHERE id = $1 AND user_id = $2 AND consumed = false AND expires_at > now()`,
    [req.params.id, req.auth.userId],
  );
  const action = rows[0];
  if (!action) throw new AppError(400, 'EXPIRED', 'This confirmation expired or was already used.');
  await query(
    `INSERT INTO user_library (user_id, book_id) VALUES ($1, $2)
     ON CONFLICT (user_id, book_id) DO NOTHING`,
    [req.auth.userId, action.book_id],
  );
  await query('UPDATE ai_pending_actions SET consumed = true WHERE id = $1', [action.id]);
  const book = await getBookDetails(action.book_id);
  res.json({ message: `Saved “${book.title}” to My Library.`, book });
}));

router.post('/actions/:id/cancel', requireUser, asyncHandler(async (req, res) => {
  await query(
    'UPDATE ai_pending_actions SET consumed = true WHERE id = $1 AND user_id = $2',
    [req.params.id, req.auth.userId],
  );
  res.json({ message: 'Cancelled.' });
}));

export default router;
