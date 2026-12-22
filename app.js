import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { config } from './config.js';
import { query } from './db/index.js';
import authRoutes from './routes/auth.js';
import userRoutes from './routes/users.js';
import bookRoutes from './routes/books.js';
import libraryRoutes from './routes/library.js';
import downloadRoutes from './routes/downloads.js';
import adminRoutes from './routes/admin.js';
import aiRoutes from './routes/ai.js';
import { notFound, errorHandler } from './middleware/errorHandler.js';

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  if (config.isProd) app.set('trust proxy', 1); // needed for correct client IPs behind a host's proxy

  app.use(helmet());
  app.use(cors({
    // Android apps send no Origin header, so they pass. Browsers must be on the allow-list.
    origin: (origin, cb) => cb(null, !origin || config.corsOrigins.includes(origin)),
  }));
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', async (_req, res, next) => {
    try { await query('SELECT 1'); res.json({ status: 'ok' }); } catch (e) { next(e); }
  });
  app.use('/api/auth', authRoutes);
  app.use('/api/users', userRoutes);
  app.use('/api/books', bookRoutes);
  app.use('/api/library', libraryRoutes);
  app.use('/api/downloads', downloadRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/ai', aiRoutes);

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
