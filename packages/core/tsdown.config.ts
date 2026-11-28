import { defineConfig } from 'tsdown'

export default defineConfig({
  entry: {
    index: 'src/index.ts',
    extension: 'src/entries/extension.ts',
    extensions: 'src/extensions/index.ts',
    commands: 'src/commands/index.ts',
    presets: 'src/presets/index.ts',
  },
  format: 'esm',
  platform: 'neutral',
  target: 'es2019',
  dts: true,
  clean: true,
})
