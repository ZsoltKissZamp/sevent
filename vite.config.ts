import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base './' so the built app also works from a sub-folder or file share.
export default defineConfig({
  base: './',
  plugins: [react()],
});
