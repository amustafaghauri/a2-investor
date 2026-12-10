import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  // Relative base: the same build runs from a root domain, a project subpath
  // (e.g. GitHub Pages) or straight off the filesystem.
  base: './',
  plugins: [react(), tailwindcss()],
  server: {
    // 5173 when free, otherwise the next port Vite can claim — the studio must
    // always come up even if another project's dev server is already running.
    port: 5173,
  },
})