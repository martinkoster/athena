import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";

export default defineConfig(async () => ({
  plugins: [react()],
  clearScreen: false,
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  server: {
    port: 1420,
    strictPort: true,
    watch: {
      ignored: ["**/src-tauri/**"],
    },
  },
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./src/test/setup.ts"],
    alias: {
      "@tauri-apps/api/core": path.resolve(__dirname, "src/test/mocks/tauri-core.ts"),
      "@tauri-apps/api/event": path.resolve(__dirname, "src/test/mocks/tauri-event.ts"),
    },
  },
}));
