import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Served from https://<user>.github.io/pokedex-sf/ on GitHub Pages,
// so the base path must match the repository name.
export default defineConfig({
  base: '/pokedex-sf/',
  plugins: [react()],
})
