import { defineConfig, mergeConfig } from "vite";
import base from "../../vite.config.ts";

process.env.VITE_CLASSROOM_ENABLED = "true";
process.env.VITE_S10_ENABLED = "true";
process.env.VITE_S11_ENABLED = "true";
process.env.VITE_S12_ENABLED = "true";

export default mergeConfig(
  base,
  defineConfig({
    cacheDir: "node_modules/.vite-s13-classroom",
    server: {
      port: 5277,
      proxy: { "/api/classroom": "http://127.0.0.1:8797" },
    },
  }),
);
