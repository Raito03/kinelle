import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/e2e',
  use: { baseURL: 'http://localhost:4173', viewport: { width: 1280, height: 720 } },
  webServer: {
    command: 'npm run build && npm run preview -- --port 4173 --strictPort',
    url: 'http://localhost:4173',
    reuseExistingServer: false,
    // A made-up repository so the update prompt can be tested against a fake API
    env: { VITE_GITHUB_REPO: 'example/streamflix' },
    timeout: 180000,
  },
});
