import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'
import pacote from './package.json' with { type: 'json' }
import { pwa } from './scripts/vite-pwa.ts'

export default defineConfig({
  // Caminhos relativos: o aplicativo funciona em qualquer endereço ou subpasta.
  base: './',
  plugins: [react(), tailwindcss(), pwa()],
  define: { __VERSAO_APP__: JSON.stringify(pacote.version) },
  resolve: { alias: { '@': path.resolve(import.meta.dirname, 'src') } },
  build: {
    target: ['es2022', 'safari16.4'],
    cssTarget: ['safari16.4'],
    assetsInlineLimit: 2048,
    chunkSizeWarningLimit: 900,
  },
  test: {
    include: ['tests/unit/**/*.test.ts'],
    environment: 'node',
  },
})
