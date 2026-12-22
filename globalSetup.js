// Starts the REAL backend (embedded database) on port 8101 for the web tests, and stops it afterwards.
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const backendDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../backend');
let child;

export async function setup() {
  child = spawn('node', ['src/server.js'], {
    cwd: backendDir,
    env: {
      ...process.env,
      NODE_ENV: 'test', PORT: '8101', HOST: '127.0.0.1', DATABASE_URL: '',
      JWT_SECRET: 'web-test-secret-web-test-secret-123456',
      CORS_ORIGINS: 'http://localhost:5173', AUTH_RATE_LIMIT_MAX: '1000', AI_RATE_LIMIT_MAX: '1000', DOWNLOAD_RATE_LIMIT_MAX: '1000', BCRYPT_ROUNDS: '4',
    },
    stdio: 'ignore',
  });
  const start = Date.now();
  while (Date.now() - start < 40000) {
    try { if ((await fetch('http://127.0.0.1:8101/api/health')).ok) return; } catch { /* not ready */ }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error('Backend did not start for web tests');
}
export async function teardown() { child?.kill(); }
