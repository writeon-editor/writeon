---
description: "Install the packages and create your first editor in plain JavaScript, React or Vue."
---

# Getting started

::: warning Release candidate
These pages describe 1.0, now a release candidate. Install it with the `rc` tag (`npm install @writeon/core@rc`); without it you get 0.x. Coming from 0.x: [Upgrading to 1.0](./upgrade-1).
:::

## Install

::: code-group

```sh [npm]
npm install @writeon/core
# and the adapter for your framework, if you use one
npm install @writeon/react   # React 18+
npm install @writeon/vue     # Vue 3.3+
```

```sh [pnpm]
pnpm add @writeon/core
# and the adapter for your framework, if you use one
pnpm add @writeon/react   # React 18+
pnpm add @writeon/vue     # Vue 3.3+
```

```sh [yarn]
# Yarn does not install peer dependencies: list them
yarn add @writeon/core prosemirror-commands prosemirror-history prosemirror-inputrules \
  prosemirror-keymap prosemirror-model prosemirror-schema-list \
  prosemirror-state prosemirror-transform prosemirror-view
# and the adapter for your framework, if you use one
yarn add @writeon/react   # React 18+
yarn add @writeon/vue     # Vue 3.3+
```

```sh [bun]
bun add @writeon/core
# and the adapter for your framework, if you use one
bun add @writeon/react   # React 18+
bun add @writeon/vue     # Vue 3.3+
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

- [Other frameworks](./frameworks): Svelte, Angular, Solid, Lit and the rest.
- [Web component](./element): `<writeon-editor>` for Blade, Twig and plain HTML forms, no build step.
- [Core concepts](./concepts): documents, extensions, commands and state.
- [Saving and loading](./saving): store JSON, convert to HTML or Markdown.
- [Security](./security): validate on the server before you store or render.
