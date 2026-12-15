import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';

export default defineConfig(({ command }) => ({
  // GitHub Pages serves the app under /penpal-log/; without this the page
  // stays blank
  base: command === 'build' ? '/penpal-log/' : '/',
  devtools: {
    apply: 'serve',
  },
  plugins: [react()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
}));
