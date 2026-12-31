import tailwindcss from '@tailwindcss/vite'
import { tanstackRouter } from '@tanstack/router-plugin/vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [tanstackRouter({ target: 'react', autoCodeSplitting: true }), react(), tailwindcss()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  server: {
    // Mesma origem que em produção (nginx): o cookie de sessão e o CSRF funcionam sem CORS.
    proxy: { '/api': 'http://localhost:8080' },
  },
  build: {
    // Fontes pequenas virariam data: URLs, que a CSP do nginx bloqueia.
    assetsInlineLimit: (arquivo) => (arquivo.endsWith('.woff2') ? false : undefined),
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    restoreMocks: true,
  },
})
