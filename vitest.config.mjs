import { defineConfig } from "vitest/config";
import { transformWithOxc } from "vite";
import react from "@vitejs/plugin-react";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function jsAsJsxPlugin() {
  return {
    name: "js-as-jsx",
    enforce: "pre",
    async transform(code, id) {
      if (!/\/src\/app\/.*\.js$/.test(id)) return null;
      return transformWithOxc(code, id, {
        lang: "jsx",
        jsx: { runtime: "automatic" },
      });
    },
  };
}

export default defineConfig({
  plugins: [jsAsJsxPlugin(), react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  test: {
    environment: "jsdom",
    setupFiles: ["./test/setup.js"],
    include: ["test/**/*.test.{js,jsx}"],
    clearMocks: true,
    restoreMocks: true,
  },
});
