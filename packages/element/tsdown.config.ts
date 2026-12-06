import { defineConfig } from 'tsdown'

// The element has no video() (yet), so the kit's video UI, which
// mountAdvanced() loads only for editors with videos, would be dead weight in
// the one-file CDN build: it gets a stub instead.
const noVideoUI = () => ({
  name: 'writeon-no-video-ui',
  load(id: string) {
    if (!/[\\/]kit[\\/](dist|src)[\\/]video-ui(\.ts|\.js)$/.test(id)) return null
    return "export function mountVideo() { throw new Error('[writeon] Videos are not in the <writeon-editor> CDN build.') }"
  },
})

export default defineConfig([
  // npm: for bundlers. Writeon and ProseMirror stay imports (one copy per app).
  {
    entry: { index: 'src/index.ts' },
    format: 'esm',
    platform: 'neutral',
    target: 'es2019',
    dts: true,
    clean: true,
    external: [/^@writeon\//, /^prosemirror-/],
  },
  // CDN: everything in one file, for pages without a build step:
  // <script type="module" src=".../dist/cdn/writeon-editor.js">. One request,
  // and one URL to pin (the advanced UI is inside, not a hashed chunk).
  {
    entry: { 'writeon-editor': 'src/index.ts' },
    outDir: 'dist/cdn',
    format: 'esm',
    platform: 'browser',
    target: 'es2020',
    dts: false,
    clean: false,
    minify: true,
    noExternal: [/./],
    outputOptions: { inlineDynamicImports: true },
    plugins: [noVideoUI()],
  },
])
