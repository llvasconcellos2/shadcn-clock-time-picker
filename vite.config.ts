import { resolve } from "node:path"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vitest/config"

export default defineConfig({
  base: "/shadcn-clock-time-picker/",
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@/registry": resolve(import.meta.dirname, "./registry"),
      "@": resolve(import.meta.dirname, "./src"),
    },
  },
  test: {
    environment: "jsdom",
    include: ["src/**/*.test.tsx"],
  },
})
