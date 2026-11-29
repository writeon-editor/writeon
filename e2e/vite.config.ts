import { defaultClientConditions, defineConfig } from 'vite'

export default defineConfig({
  root: 'fixture',
  // The workspace packages' TypeScript sources: tests see library edits at once.
  resolve: { conditions: ['@writeon/source', ...defaultClientConditions] },
})
