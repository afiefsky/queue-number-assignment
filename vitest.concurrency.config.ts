import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["tests/concurrency/**/*.test.ts"],
    setupFiles: ["tests/setup.ts"],
    testTimeout: 120_000,
    hookTimeout: 120_000,
    fileParallelism: false,
  },
});
