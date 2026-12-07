---
description: "Install the packages and create your first editor in plain JavaScript, React or Vue."
---

# Getting started

::: tip Coming from 0.x?
See [Upgrading to 1.0](./upgrade-1). What a version may change is on the [Stability](./stability) page.
:::

## Which packages you need

Start with `@writeon/core`; add the others when you need what they do.

| Package             | What it gives                                                        | When                                    |
| ------------------- | -------------------------------------------------------------------- | --------------------------------------- |
| `@writeon/core`     | The editor: text, headings, lists, links, undo                       | Always                                  |
| `@writeon/react`, `@writeon/vue` | `useEditor()` and `<EditorContent>` for your components | In a React or Vue app                   |
| `@writeon/kit`      | A ready toolbar, menus and styles                                    | When you do not want to build the UI ([Default kit](./kit)) |
| `@writeon/advanced` | Task lists, code blocks, images, tables, mentions, videos            | When you need them ([Basic and advanced](./basic-and-advanced)) |
| `@writeon/html`, `@writeon/markdown` | Convert the document to and from HTML or Markdown   | To show or import content ([Saving and loading](./saving)) |
| `@writeon/server`   | Check and clean documents that come from the browser                 | On your server ([Security](./security)) |

No build step (Blade, Twig, plain HTML)? Use the [web component](./element) from a CDN instead.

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

The `onChange` above logs the document as JSON: that is what you save (see [Saving and loading](./saving)).

### Try it

Here is the same editor running. The core has **no toolbar**: it gives the editing, and the buttons are yours (one **Bold** button here) or the [default kit](./kit)'s. Try:

- `## ` at the start of a line for a heading, `- ` for a list, `1. ` for a numbered list, `> ` for a quote;
- `**bold**` or `*italic*` as you type;
- select text and press **Bold**, or `Ctrl+B` (`⌘B` on a Mac);
- `Ctrl+Z` (`⌘Z`) to undo, `Ctrl+Shift+Z` (`⌘⇧Z`) to redo.

<Demo name="first-editor">

<<< @/snippets/demo-first-editor.ts

</Demo>

The example takes its text styles from the kit's CSS; without any CSS the editor works but looks like plain text (see [Styles](#styles)).

## Styles

The core ships no styles. ProseMirror needs this one rule so spaces and line breaks show correctly:

```css
.ProseMirror {
  white-space: pre-wrap;
  word-wrap: break-word;
}
```

A `placeholder` is shown only with CSS too. The empty first paragraph gets `data-placeholder` with its text:

```css
.ProseMirror > [data-empty]::before {
  content: attr(data-placeholder);
  float: left;
  height: 0;
  color: #6b7280;
  pointer-events: none;
}
```

Headings, lists and quotes take your site's styles for `h2`, `ul`, `blockquote` and so on inside `.ProseMirror`. Or use the [default kit](./kit)'s CSS: a themeable toolbar and content styles in one file; its content styles also work without its toolbar, as in the example above (`import '@writeon/kit/style.css'` and the classes `writeon-root` and `writeon-content`).

## Next

- [Other frameworks](./frameworks): Svelte, Angular, Solid, Lit and the rest.
- [Web component](./element): `<writeon-editor>` for Blade, Twig and plain HTML forms, no build step.
- [Core concepts](./concepts): documents, extensions, commands and state.
- [Saving and loading](./saving): store JSON, convert to HTML or Markdown.
- [Security](./security): validate on the server before you store or render.
