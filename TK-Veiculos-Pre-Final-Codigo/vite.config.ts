import { defineConfig } from "vitest/config";
import { loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import fipe from "./api/fipe.js";
export default defineConfig({
  plugins: [
    react(),
    {
      name: "fipe-local-api",
      configureServer(server) {
        const env = loadEnv(server.config.mode, server.config.envDir, "FIPE_");
        const plateEnv = loadEnv(
          server.config.mode,
          server.config.envDir,
          "PLACAEFIPE_",
        );
        process.env.FIPE_SUBSCRIPTION_TOKEN ??=
          env.FIPE_SUBSCRIPTION_TOKEN || "";
        process.env.FIPE_PLACAFIPE_TOKEN ??= env.FIPE_PLACAFIPE_TOKEN || "";
        process.env.FIPE_PLACAFIPE_ENABLED ??= env.FIPE_PLACAFIPE_ENABLED || "";
        process.env.PLACAEFIPE_API_KEY ??= plateEnv.PLACAEFIPE_API_KEY || "";
        server.middlewares.use("/api/fipe", fipe);
      },
    },
  ],
  server: { host: "0.0.0.0", port: 4190 },
  build: { outDir: "dist" },
  test: { include: ["src/**/*.test.ts", "api/**/*.test.ts"] },
});
