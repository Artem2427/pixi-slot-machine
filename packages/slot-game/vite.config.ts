import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

export default defineConfig({
  // Relative base so the build works on GitHub Pages (/<repo>/) and any static host.
  base: './',
  plugins: [vue()],
  build: {
    target: 'es2022',
    sourcemap: true,
    // Pixi's core is ~500 kB minified on its own (renderers stay lazily split by Pixi itself).
    chunkSizeWarningLimit: 650,
    rolldownOptions: {
      output: {
        // Vendor chunks change less often than game code → better long-term caching.
        // Pixi is left to its own splitting so WebGPU/Canvas renderers stay lazy-loaded.
        codeSplitting: {
          groups: [
            { name: 'vue', test: /node_modules[\\/](vue|@vue|pinia)/ },
            { name: 'gsap', test: /node_modules[\\/]gsap/ },
          ],
        },
      },
    },
  },
});
