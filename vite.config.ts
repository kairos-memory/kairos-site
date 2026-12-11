import { realpathSync } from 'node:fs'

import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [react()],
  // Relative asset paths, so the build works at any address, such as a GitHub Pages project site (/kairos-site/).
  base: './',
  build: { outDir: 'dist', emptyOutDir: true },
  // node_modules may be a link to the dashboard's installed packages; let the dev server read through it.
  server: { port: 5180, strictPort: true, fs: { allow: ['.', realpathSync('node_modules')] } },
  preview: { port: 5181, strictPort: true },
  test: { include: ['tests/**/*.test.ts'], environment: 'node' },
})
