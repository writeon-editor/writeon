import { defineConfig, postcssIsolateStyles } from 'vitepress'

export default defineConfig({
  title: 'mfsv-rte',
  description: 'A framework-agnostic, headless, accessible rich text editor built on ProseMirror.',
  lang: 'en',
  cleanUrls: true,
  lastUpdated: false,
  themeConfig: {
    nav: [
      { text: 'Guide', link: '/guide/getting-started' },
      { text: 'Recipes', link: '/recipes/upload-s3' },
      { text: 'API', link: '/api/' },
    ],
    sidebar: [
      {
        text: 'Guide',
        items: [
          { text: 'Getting started', link: '/guide/getting-started' },
          { text: 'Core concepts', link: '/guide/concepts' },
          { text: 'Basic and advanced', link: '/guide/basic-and-advanced' },
          { text: 'Saving and loading', link: '/guide/saving' },
          { text: 'Server-side rendering', link: '/guide/ssr' },
          { text: 'Security', link: '/guide/security' },
          { text: 'Accessibility', link: '/guide/accessibility' },
          { text: 'Default kit', link: '/guide/kit' },
          { text: 'Headless UI', link: '/guide/headless-ui' },
        ],
      },
      {
        text: 'Recipes',
        items: [
          { text: 'Image uploads to S3', link: '/recipes/upload-s3' },
          { text: 'Mentions from your backend', link: '/recipes/mentions' },
          { text: 'Your own extension', link: '/recipes/custom-extension' },
          { text: 'Your own toolbar', link: '/recipes/custom-toolbar' },
        ],
      },
      { text: 'API', items: [{ text: 'Packages', link: '/api/' }] },
    ],
    search: { provider: 'local' },
    outline: [2, 3],
  },
  vite: {
    // Use the workspace packages' TypeScript sources, like the examples do.
    resolve: { conditions: ['@mfsv-rte/source'] },
    ssr: { noExternal: [/^@mfsv-rte\//] },
    // Keep VitePress's article styles (.vp-doc) out of the live editor (.vp-raw),
    // so the demo looks exactly like the kit does in an app. Applies to builds
    // (and `vitepress preview`); `vitepress dev` still shows the leak.
    css: { postcss: { plugins: [postcssIsolateStyles({ includeFiles: [/vp-doc\.css/] })] } },
  },
})
