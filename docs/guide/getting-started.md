---
description: "Install the packages and create your first editor in plain JavaScript, React or Vue."
---

# Getting started

::: warning Early development
mfsv-rte is not published to npm yet. The API may still change before 1.0.
:::

## Install

::: code-group

```sh [npm]
npm install @mfsv-rte/core
# and the adapter for your framework, if you use one
npm install @mfsv-rte/react   # React 18+
npm install @mfsv-rte/vue     # Vue 3.3+
```

```sh [pnpm]
pnpm add @mfsv-rte/core
# and the adapter for your framework, if you use one
pnpm add @mfsv-rte/react   # React 18+
pnpm add @mfsv-rte/vue     # Vue 3.3+
```

```sh [yarn]
# Yarn does not install peer dependencies: list them
yarn add @mfsv-rte/core prosemirror-commands prosemirror-history prosemirror-inputrules \
  prosemirror-keymap prosemirror-model prosemirror-schema-list \
  prosemirror-state prosemirror-transform prosemirror-view
# and the adapter for your framework, if you use one
yarn add @mfsv-rte/react   # React 18+
yarn add @mfsv-rte/vue     # Vue 3.3+
```

```sh [bun]
bun add @mfsv-rte/core
# and the adapter for your framework, if you use one
bun add @mfsv-rte/react   # React 18+
bun add @mfsv-rte/vue     # Vue 3.3+
```

:::

ProseMirror packages are peer dependencies, so your app has one copy of each. npm (7+), pnpm and bun install them for you; with Yarn, add them yourself as shown.

## Your first editor

An editor is made of **extensions**. `basic()` gives paragraphs, headings, bold, italic, underline, strike, inline code, links, lists, blockquotes, line breaks and undo/redo.

Every editor needs a **label**: the accessible name screen readers announce for the editable area.

::: code-group

<<< @/snippets/quickstart-vanilla.ts [Vanilla]

<<< @/snippets/quickstart-react.tsx [React]

<<< @/snippets/QuickstartVue.vue [Vue]

:::

## Styles

The core ships no styles. ProseMirror needs this one rule so spaces and line breaks show correctly:

```css
.ProseMirror {
  white-space: pre-wrap;
  word-wrap: break-word;
}
```

Or use the [default kit](./kit): a themeable toolbar and content styles in one CSS file.

## Next

- [Core concepts](./concepts): documents, extensions, commands and state.
- [Saving and loading](./saving): store JSON, convert to HTML or Markdown.
- [Security](./security): validate on the server before you store or render.
