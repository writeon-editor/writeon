---
description: "Server-side rendering with Next.js and Nuxt: what runs on the server and how the editor hydrates."
---

# Server-side rendering

With server-side rendering (SSR), the server sends the page as finished HTML, so the reader sees the content before any JavaScript runs. Then the JavaScript loads in the browser and makes the page interactive; this step is called *hydration*.

The core and the adapters run on the server without touching the DOM. The editor itself can only mount in the browser, so on the server `<EditorContent>` renders an empty element, unless you give it the HTML to show.

Pass `html` made with `toHTML()` from the same document. The page shows the content immediately, and the editor takes over that element when it mounts. Only the first value is used.

::: code-group

<<< @/snippets/ssr-next.tsx [Next.js]

<<< @/snippets/SsrNuxt.vue [Nuxt]

:::

Things to know:

- Create `extensions` once (outside the component) and share the same array.
- `useEditor()` reads `content` and `label` once, on creation. Use `editor.setContent()` to replace the document later.
- The default kit's `<Toolbar>` reserves its height before it mounts, so the page does not jump.
