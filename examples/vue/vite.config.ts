import tailwindcss from '@tailwindcss/vite'
import vue from '@vitejs/plugin-vue'
import { defaultClientConditions, defineConfig } from 'vite'

export default defineConfig({
  plugins: [vue(), tailwindcss()],
  // Use the workspace packages' TypeScript sources, so library edits show up instantly.
  resolve: { conditions: ['@mfsv-rte/source', ...defaultClientConditions] },
})
