import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

const root = fileURLToPath(new URL(".", import.meta.url));

const project = (name: string, testTimeout: number) => ({
  plugins: [react()],
  resolve: { alias: { "@": root } },
  test: {
    name,
    include: [`tests/${name}/**/*.test.{ts,tsx}`],
    environment: "node" as const, // a component test asks for jsdom at the top of its file
    testTimeout,
  },
});

export default defineConfig({
  test: { projects: [project("unit", 15_000), project("integration", 60_000)] },
});
