import { defineConfig } from 'vite';

export default defineConfig({
  base: '/Lyoficon/',
  server: {
    port: 5173,
    strictPort: true,
  },
  build: {
    outDir: 'dist',
    assetsInlineLimit: 0,
  },
});
