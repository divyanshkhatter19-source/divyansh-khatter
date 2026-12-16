import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  build: {
    target: 'es2022',
    // three.js alone is larger than Vite's default warning size. It loads after the page is readable.
    chunkSizeWarningLimit: 1200,
  },
});
