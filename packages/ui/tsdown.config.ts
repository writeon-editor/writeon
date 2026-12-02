import { defineConfig } from 'tsdown'

export default defineConfig({
  entry: {
    index: 'src/index.ts',
    'locales/en': 'src/locales/en.ts',
    'locales/uz': 'src/locales/uz.ts',
    'locales/ru': 'src/locales/ru.ts',
  },
  format: 'esm',
  platform: 'neutral',
  target: 'es2019',
  dts: true,
  clean: true,
})
