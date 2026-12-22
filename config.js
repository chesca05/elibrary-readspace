import 'dotenv/config';

const env = process.env.NODE_ENV || 'development';
const isProd = env === 'production';

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  throw new Error(
    'JWT_SECRET is missing or too short (need 32+ characters). Copy .env.example to .env and set it.'
  );
}
if (isProd && !process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL is required in production.');
}

export const config = {
  env,
  isProd,
  port: Number(process.env.PORT) || 8080,
  // Production hosts (e.g. Wasmer) need 0.0.0.0. In development, leave unset so both IPv4 and IPv6 'localhost' work.
  host: process.env.HOST || (isProd ? '0.0.0.0' : undefined),
  jwtSecret: process.env.JWT_SECRET,
  sessionDays: Number(process.env.SESSION_DAYS) || 7,
  guestHours: Number(process.env.GUEST_HOURS) || 4,
  bcryptRounds: Number(process.env.BCRYPT_ROUNDS) || 10,
  authRateLimitMax: Number(process.env.AUTH_RATE_LIMIT_MAX) || 30,
  corsOrigins: (process.env.CORS_ORIGINS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
  databaseUrl: process.env.DATABASE_URL || '',
  databaseSsl: process.env.DATABASE_SSL !== 'false',
  pgliteDir: process.env.PGLITE_DIR || 'memory://',
  guestDownloadLimit: Number(process.env.GUEST_DOWNLOAD_LIMIT) || 5,
  userDownloadLimit: Number(process.env.USER_DOWNLOAD_LIMIT) || 10,
  adminEmail: (process.env.ADMIN_EMAIL || '').trim().toLowerCase(),
  adminPassword: process.env.ADMIN_PASSWORD || '',
  groqApiKey: process.env.GROQ_API_KEY || '',
  openaiApiKey: process.env.OPENAI_API_KEY || '',
};
