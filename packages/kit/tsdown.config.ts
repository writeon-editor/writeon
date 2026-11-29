import { defineConfig } from 'tsdown'

export default defineConfig({
  entry: {
    index: 'src/index.ts',
    advanced: 'src/advanced.ts',
    react: 'src/react.ts',
    vue: 'src/vue.ts',
  },
  format: 'esm',
  platform: 'neutral',
  target: 'es2019',
  dts: true,
  clean: true,
  // Wrappers import their framework; never bundle it.
  external: ['react', 'vue', /^@mfsv-rte\//, /^@floating-ui\//],
})
