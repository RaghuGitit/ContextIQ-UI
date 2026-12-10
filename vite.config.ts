import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [react()],
  test: {
    env: { VITE_MODELS: 'smart-router,alternate-test-model', VITE_DEFAULT_MODEL: 'smart-router' },
    environment: 'jsdom',
    maxWorkers: 2,
    setupFiles: ['./tests/setup.ts'],
    restoreMocks: true,
  },
})
