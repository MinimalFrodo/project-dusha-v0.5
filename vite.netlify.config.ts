import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  base: "/",
  publicDir: "public",
  plugins: [react()],
  build: {
    outDir: "dist-netlify",
    emptyOutDir: true,
    sourcemap: false,
    target: "es2020",
  },
  preview: {
    host: "0.0.0.0",
    port: 4174,
  },
});
