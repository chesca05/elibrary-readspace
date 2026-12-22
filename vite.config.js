import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: { port: 5173 },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './test/setup.js',
    globalSetup: './test/globalSetup.js',
    env: { VITE_API_URL: 'http://127.0.0.1:8101' }, // tests talk to a real backend started on this port
    testTimeout: 40000,
  },
});
