import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    // Browser sees one origin, so login cookies work without CORS setup.
    proxy: { '/api': process.env.API_URL || 'http://localhost:4000' },
  },
  test: {
    environment: 'jsdom',
    setupFiles: './tests/setup.js',
  },
});
