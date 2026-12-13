import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import fipe from "./api/fipe.js";
export default defineConfig({
  plugins: [
    react(),
    {
      name: "fipe-local-api",
      configureServer(server) {
        server.middlewares.use("/api/fipe", fipe);
      },
    },
  ],
  server: { host: "0.0.0.0", port: 4190 },
  build: { outDir: "dist" },
  test: { include: ["src/**/*.test.ts", "api/**/*.test.ts"] },
});
