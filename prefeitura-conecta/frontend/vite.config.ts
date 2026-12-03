/// <reference types="vitest" />
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// Em desenvolvimento, /api é encaminhado ao backend (sem CORS no navegador).
// O alvo pode ser alterado com VITE_BACKEND_URL no arquivo .env.local.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
    plugins: [react()],
    server: {
      port: 5173,
      strictPort: true,
      // 127.0.0.1 em vez de localhost: no Windows o Node pode resolver localhost para IPv6 (::1) e não achar o backend.
      proxy: { '/api': { target: env.VITE_BACKEND_URL || 'http://127.0.0.1:8080', changeOrigin: true, timeout: 20000, proxyTimeout: 20000 } },
    },
    test: { environment: 'jsdom' },
  };
});
