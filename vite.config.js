import { svelte } from '@sveltejs/vite-plugin-svelte'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  // Relative asset paths, so the build works at any address (GitHub Pages
  // serves project sites from /recipe-app/). Routing is hash-based, so no
  // server rewrites are needed.
  base: './',
  plugins: [svelte()],
})
