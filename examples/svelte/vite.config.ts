import { svelte } from '@sveltejs/vite-plugin-svelte'
import { defaultClientConditions, defineConfig } from 'vite'

export default defineConfig({
  plugins: [svelte()],
  // Use the workspace packages' TypeScript sources, so library edits show up instantly.
  resolve: { conditions: ['@writeon/source', ...defaultClientConditions] },
})
