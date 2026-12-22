import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  test: {
    // jsdom simula o navegador (DOM e localStorage) para hooks e componentes.
    environment: 'jsdom',
    // Sufixo .spec de propósito: o `npm test` da raiz roda `node --test`, que
    // descobre sozinho todo *.test.js do repositório e tentaria rodar estes também.
    include: ['src/**/*.spec.{js,jsx}'],
    setupFiles: ['./src/testes/configurar.js'],
  },
})
