import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// GitHub Pages はサブパス配信（https://tonbiattack.github.io/rust-duel/）。
// 本番ビルドと preview はサブパス、`vite dev` のみルート配信。
export default defineConfig(({ mode }) => ({
  base: mode === "development" ? "/" : "/rust-duel/",
  plugins: [react()],
  build: {
    outDir: "dist",
    sourcemap: false,
    target: "es2022",
  },
  server: {
    port: 5173,
    strictPort: false,
  },
  preview: {
    port: 4173,
    strictPort: false,
  },
}));
