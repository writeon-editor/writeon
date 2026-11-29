import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defaultClientConditions, defineConfig } from 'vite'
import { uploadServer } from '../shared/vite-upload.mjs'

export default defineConfig({
  plugins: [react(), tailwindcss(), uploadServer()],
  // Use the workspace packages' TypeScript sources, so library edits show up instantly.
  resolve: { conditions: ['@mfsv-rte/source', ...defaultClientConditions] },
})
