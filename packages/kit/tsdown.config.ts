import { defineConfig } from 'tsdown'

export default defineConfig({
  entry: {
    index: 'src/index.ts',
    advanced: 'src/advanced.ts',
    react: 'src/react.ts',
    vue: 'src/vue.ts',
    // Not in "exports": loaded by advanced.js when the editor has video(), and
    // replaced with a stub in the <writeon-editor> CDN build (no videos there).
    'video-ui': 'src/video-ui.ts',
  },
  format: 'esm',
  platform: 'neutral',
  target: 'es2019',
  dts: true,
  clean: true,
  // Wrappers import their framework; never bundle it.
  external: ['react', 'vue', /^@writeon\//, /^@floating-ui\//],
})
