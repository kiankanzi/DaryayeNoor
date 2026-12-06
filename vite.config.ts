import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Relative base + hash routing: the build runs from any folder,
// e.g. GitHub Pages (/daryayenoor/) or the clinic site (/portal/).
export default defineConfig({
  plugins: [react()],
  base: './',
});
