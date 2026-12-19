import { defineConfig } from 'vite';

export default defineConfig({
  base: '/shadedesk-bnb/',
  build: {
    outDir: 'docs',
    emptyOutDir: false,
    target: 'es2022',
  },
  server: {
    port: 4173,
    strictPort: false,
  },
});
