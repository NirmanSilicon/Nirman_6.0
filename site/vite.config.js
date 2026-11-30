import { copyFileSync, mkdirSync } from "node:fs";
import path from "node:path";
import { defineConfig } from "vite";

function copyStaticAssets() {
  return {
    name: "copy-docuready-assets",
    closeBundle() {
      const outAssets = path.resolve(import.meta.dirname, "dist/assets");
      mkdirSync(outAssets, { recursive: true });
      copyFileSync(
        path.resolve(import.meta.dirname, "assets/docuready-logo.png"),
        path.join(outAssets, "docuready-logo.png")
      );
    }
  };
}

export default defineConfig({
  base: "/",
  publicDir: false,
  build: {
    outDir: "dist",
    emptyOutDir: true
  },
  plugins: [copyStaticAssets()]
});
