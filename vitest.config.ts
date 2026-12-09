import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: 'engine',
          root: './packages/engine',
          include: ['tests/**/*.test.ts'],
          environment: 'node',
        },
      },
      {
        test: {
          name: 'game',
          root: './packages/slot-game',
          include: ['tests/**/*.test.ts'],
          environment: 'node',
        },
      },
    ],
    passWithNoTests: true,
  },
});
