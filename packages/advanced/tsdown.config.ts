import { defineConfig } from 'tsdown'

export default defineConfig({
  entry: {
    index: 'src/index.ts',
    schema: 'src/schema.ts',
    formatting: 'src/formatting.ts',
    embed: 'src/embed.ts',
    video: 'src/video.ts',
  },
  format: 'esm',
  platform: 'neutral',
  target: 'es2019',
  dts: true,
  clean: true,
})
