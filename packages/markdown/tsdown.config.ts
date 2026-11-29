import { defineConfig } from 'tsdown'

export default defineConfig({
  entry: { index: 'src/index.ts', paste: 'src/paste.ts' },
  format: 'esm',
  platform: 'neutral',
  target: 'es2019',
  dts: true,
  clean: true,
})
