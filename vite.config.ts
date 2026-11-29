import { defineConfig } from 'vite';
import { prerenderPlugin } from './src/ui/prerender-plugin';

export default defineConfig({
  plugins: [prerenderPlugin()],
  assetsInclude: ['**/*.wasm'],
  build: {
    target: 'es2022',
  },
});
