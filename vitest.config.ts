import { defineConfig } from 'vitest/config'

// Pure-math unit tests for src/utils/indexMath.ts — no DOM, no bundling required.
export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
    reporters: ['default'],
  },
})