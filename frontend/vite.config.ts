import path from "path"
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { liveCryptoApiPlugin } from './server/liveCryptoMiddleware.ts'

export default defineConfig({
  plugins: [
    liveCryptoApiPlugin(),
    react(),
    tailwindcss(),
  ],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname || path.dirname(new URL(import.meta.url).pathname), "./src"),
      buffer: "buffer",
    },
  },
  define: {
    'global': 'window',
  },
  build: {
    chunkSizeWarningLimit: 1000,
    rollupOptions: {
      output: {
        manualChunks(id: string) {
          if (id.includes('node_modules')) {
            if (id.includes('react') || id.includes('react-dom') || id.includes('react-router')) {
              return 'vendor-react';
            }
            if (id.includes('lucide-react') || id.includes('gsap')) {
              return 'vendor-ui';
            }
            if (id.includes('lightweight-charts')) {
              return 'vendor-charts';
            }
          }
        },
      },
    },
  },
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:8080',
        changeOrigin: true,
      },
      '/ws': {
        target: 'http://localhost:8080',
        ws: true,
      },
    },
  },
})