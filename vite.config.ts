/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
import { budget } from './src/test-budget';

// The pace pins and other files that take more than a few seconds each
// (`npm run test:pace`). Everything else is the fast set (`npm test`).
// docs/agents/workflow.md says which to run when.
const SLOW = [
  'src/pace/registry*.test.ts',
  'src/pace/run.test.ts',
  'src/pace/swarm.test.ts',
  'src/pace/rubedo.test.ts',
  'src/pace/searching.*.test.ts',
];

export default defineConfig({
  plugins: [preact()],
  server: {
    // IPv4 loopback so `tailscale serve 5173` (which proxies to 127.0.0.1) reaches it;
    // allow the tailnet hostname so the laptop can open it over Tailscale.
    host: '127.0.0.1',
    allowedHosts: ['.ts.net'],
  },
  test: {
    // Long enough that only a hang fails; "stays fast" tests carry their own budgets.
    testTimeout: budget(30_000),
    hookTimeout: budget(30_000),
    projects: [
      {
        extends: true,
        test: { name: 'fast', include: ['src/**/*.test.ts', 'src/**/*.test.tsx', 'scripts/**/*.test.ts'], exclude: SLOW },
      },
      { extends: true, test: { name: 'pace', include: SLOW } },
    ],
  },
});
