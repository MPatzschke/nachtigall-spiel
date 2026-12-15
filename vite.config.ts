import { defineConfig } from 'vite';

// base: './' erlaubt Deployment in Unterordnern (z. B. GitHub Pages, itch.io).
export default defineConfig({
  base: './',
  build: {
    chunkSizeWarningLimit: 2000,
    rollupOptions: { input: { main: 'index.html' } }
  },
  server: { host: true }
});
