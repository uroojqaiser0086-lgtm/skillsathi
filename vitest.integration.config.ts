import { defineConfig } from "vitest/config";
import { resolve } from "node:path";

// Integration tests: a disposable local stack (Postgres + every migration + PostgREST)
// and a mock n8n. Never touches the production Supabase project or the live n8n.
export default defineConfig({
  resolve: {
    alias: {
      "@content": resolve(__dirname, "content"),
      "@": resolve(__dirname, "src"),
      "server-only": resolve(__dirname, "tests/stubs/server-only.ts"),
    },
  },
  test: {
    include: ["tests/integration/**/*.test.ts"],
    environment: "node",
    globalSetup: ["tests/integration/globalSetup.ts"],
    setupFiles: ["tests/integration/env.ts"],
    pool: "forks",
    poolOptions: { forks: { singleFork: true } },
    fileParallelism: false,
    testTimeout: 30_000,
    hookTimeout: 60_000,
  },
});
