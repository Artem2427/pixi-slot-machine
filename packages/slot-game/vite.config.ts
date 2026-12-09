import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

export default defineConfig({
  // Relative base so the build works on GitHub Pages (/<repo>/) and any static host.
  base: './',
  plugins: [vue()],
  build: {
    target: 'es2022',
    sourcemap: true,
  },
});
