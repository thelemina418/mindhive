/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';

export default defineConfig({
  plugins: [preact()],
  server: {
    // IPv4 loopback so `tailscale serve 5173` (which proxies to 127.0.0.1) reaches it;
    // allow the tailnet hostname so the laptop can open it over Tailscale.
    host: '127.0.0.1',
    allowedHosts: ['.ts.net'],
  },
  test: {
    include: ['src/**/*.test.ts', 'src/**/*.test.tsx', 'scripts/**/*.test.ts'],
  },
});
