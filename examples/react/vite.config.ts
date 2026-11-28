import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defaultClientConditions, defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Use the workspace packages' TypeScript sources, so library edits show up instantly.
  resolve: { conditions: ['@mfsv-rte/source', ...defaultClientConditions] },
})
