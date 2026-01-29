import path from 'path';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '');
  return {
    // Base path relativo para suportar diferentes contextos de hospedagem (inclusive Electron se servido via file:// no futuro)
    base: './',
    server: {
      port: 3000,
      host: '0.0.0.0',
      proxy: {
        '/api': {
          target: 'http://localhost:8080',
          changeOrigin: true,
        },
      },
      watch: {
        usePolling: true,
      },
    },
    build: {
      outDir: 'dist/client',
      emptyOutDir: true,
      // Otimizações para app desktop
      target: 'chrome120', // Electron usa Chromium recente
      minify: 'esbuild',
      assetsDir: 'assets',
      rollupOptions: {
        output: {
          manualChunks: {
            vendor: ['react', 'react-dom', 'react-router-dom'],
            maps: ['leaflet', 'react-leaflet'],
            charts: ['recharts'],
            ui: ['@azure/msal-browser', '@azure/msal-react'],
          }
        }
      }
    },
    plugins: [react()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      }
    }
  };
});
