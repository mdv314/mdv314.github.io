import { defineConfig } from 'vite';
import { prerenderPlugin } from './src/prerender-plugin';

export default defineConfig({
  // GitHub Pages serves project sites from /<repo>/; the deploy workflow sets BASE_PATH.
  base: process.env.BASE_PATH ?? '/',
  plugins: [prerenderPlugin()],
  assetsInclude: ['**/*.wasm'],
  build: {
    target: 'es2022',
  },
});
