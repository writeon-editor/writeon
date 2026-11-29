import tailwindcss from '@tailwindcss/vite'
import vue from '@vitejs/plugin-vue'
import { defaultClientConditions, defineConfig } from 'vite'
import { uploadServer } from '../shared/vite-upload.mjs'

export default defineConfig({
  plugins: [vue(), tailwindcss(), uploadServer()],
  // Use the workspace packages' TypeScript sources, so library edits show up instantly.
  resolve: { conditions: ['@mfsv-rte/source', ...defaultClientConditions] },
})
