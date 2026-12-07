import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  // Relatieve paden: de build werkt dan ook in een submap, zoals op GitHub Pages.
  base: './',
  plugins: [react()],
  server: { port: 5173 },
});
