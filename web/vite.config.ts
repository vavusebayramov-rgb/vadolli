import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Dev: /api sorğuları lokal NestJS serverinə (3000) yönləndirilir.
export default defineConfig({
  plugins: [react()],
  server: { port: 5173, proxy: { '/api': 'http://localhost:3000' } },
});
