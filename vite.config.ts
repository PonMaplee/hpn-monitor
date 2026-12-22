/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'
import { mongoDev } from './server/mongo-dev.ts'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), mongoDev()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
  },
})
