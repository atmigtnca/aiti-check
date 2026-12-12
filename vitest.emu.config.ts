import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    include: ['test/emu/**/*.test.ts'],
    environment: 'node',
    testTimeout: 30000,
    env: {
      VITE_USE_EMULATOR: '1',
      VITE_FIREBASE_PROJECT_ID: 'demo-aiti',
      VITE_FIREBASE_AUTH_DOMAIN: 'demo-aiti.firebaseapp.com',
      VITE_FIREBASE_API_KEY: 'demo-api-key',
    },
  },
});
