import { defineConfig } from "vitest/config";
import { resolve } from "node:path";

// Unit tests: no network, no secrets, no database. Run in CI on every push.
export default defineConfig({
  resolve: {
    alias: {
      "@content": resolve(__dirname, "content"),
      "@": resolve(__dirname, "src"),
      "server-only": resolve(__dirname, "tests/stubs/server-only.ts"),
    },
  },
  test: {
    include: ["tests/unit/**/*.test.ts"],
    environment: "node",
  },
});
