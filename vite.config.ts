import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  base: './', // CRITICAL: This ensures assets load correctly in APK/WebView
  define: {
    // This prevents "ReferenceError: process is not defined" in browsers/StackBlitz
    'process.env': {} 
  },
  build: {
    outDir: 'dist',
    sourcemap: true
  }
});