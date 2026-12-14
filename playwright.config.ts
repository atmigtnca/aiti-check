import process from 'node:process';

import { defineConfig, devices } from '@playwright/test';
import { viteEmulatorPorts } from './e2e/support/emulator';
import { previewOriginFor, previewPortFor } from './e2e/support/previewPort';

const CHECKOUT_ROOT = process.cwd();
const EMU_PORTS = viteEmulatorPorts(process.env);

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [['list']],
  use: {
    baseURL: previewOriginFor(CHECKOUT_ROOT),
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'VITE_USE_EMULATOR=1 npm run build && npm run preview:e2e',
    env: {
      E2E_PORT: String(previewPortFor(CHECKOUT_ROOT)),
      VITE_EMU_AUTH_PORT: String(EMU_PORTS.authPort),
      VITE_EMU_FIRESTORE_PORT: String(EMU_PORTS.firestorePort),
    },
    url: previewOriginFor(CHECKOUT_ROOT),
    reuseExistingServer: false,
    timeout: 180000,
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
});
