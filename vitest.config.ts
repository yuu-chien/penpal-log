import { defineConfig, mergeConfig } from 'vitest/config';

import viteConfig from './vite.config.ts';

// vite.config.ts is a function, so call it before merging
export default defineConfig((configEnv) =>
  mergeConfig(
    viteConfig(configEnv),
    defineConfig({
      test: {
        environment: 'jsdom',
        setupFiles: ['./src/test/setup.ts'],
        include: ['src/**/*.test.{ts,tsx}'],
        coverage: {
          provider: 'v8',
          include: ['src/**/*.{ts,tsx}'],
          exclude: ['src/**/*.test.{ts,tsx}', 'src/test/**', 'src/main.tsx'],
        },
      },
    }),
  ),
);
