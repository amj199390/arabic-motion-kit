import {defineConfig} from 'vitest/config';

// Real renders through Chrome and FFmpeg. Slow (1–3 minutes on a laptop), so kept apart from `npm test`.
export default defineConfig({
  test: {
    include: ['tests/render/**/*.test.ts'],
    environment: 'node',
    testTimeout: 240_000,
    hookTimeout: 240_000,
    fileParallelism: false,
  },
});
