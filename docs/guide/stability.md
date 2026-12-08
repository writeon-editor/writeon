---
description: "What a Writeon release may change: semver from 1.0, stored documents that always load, deprecations, supported browsers and Node.js."
---

# Stability

From 1.0, Writeon follows [semantic versioning](https://semver.org): a patch fixes, a minor adds, and only a major breaks. This page says what counts as breaking.

A version is `major.minor.patch`. From `1.1.0`, the next release is `1.1.1` if it only fixes, `1.2.0` if it adds something, and `2.0.0` if it breaks something. `npm install @writeon/core` writes `"^1.1.0"` in your `package.json`: updates take every `1.x` release, never `2.0.0`, so an update does not break your code.

::: warning Before 1.0
In 0.x a minor release may still break the API; its changelog says how to update. Stored documents are the exception: the promise below already holds since 0.1.0.
:::

## Stored documents

**Every 1.x release reads every document stored since 0.1.0.** You never have to rewrite your database for a Writeon update.

- A document carries its format version (`schemaVersion`). When the format changes, the release ships a migration, and `createEditor()` and `validate()` apply it on load. To store the upgraded form, run `migrateDoc()` yourself.
- An older release refuses a document from a newer one with a clear error instead of loading it partly.
- A test keeps the promise: documents with every node, mark and attribute, as the published releases since 0.1.0 stored them, must load, pass `validate()` in strict mode and render to the same HTML in every 1.x release. The HTML those releases wrote (what a form with `<writeon-editor>` stores) must read back to the same document.

## What semver covers

- **The TypeScript API**: everything the package entry points export (`@writeon/core`, `@writeon/advanced/schema`, …). The repository keeps it as text in [`api/`](https://github.com/writeon-editor/writeon/tree/main/api), and a pull request that changes it shows the change there.
- **The document format**: `DocJSON`, the node, mark and attribute names, and what each value means.
- **The HTML of `toHTML()` and `toSafeHTML()`**: the elements, attributes and classes they write for a document. A minor release may add an attribute, never remove or rename one. `fromHTML()` reads what every earlier 1.x wrote.
- **The kit's styling hooks**: the `--writeon-*` CSS variables, `.writeon-root`, `.writeon-content` and `data-theme`.
- **`<writeon-editor>`**: the tag name, its attributes, properties and events, and what it sends with the form.
- **Error codes** of `validate()` (`unknown-node`, `unsafe-url`, …). Messages are for people and can change.

## Types in a minor release

A minor release only adds to the TypeScript API, but "adds" includes a few changes your code can notice:

- **New optional options and new exports.** Nothing to do.
- **New fields in objects Writeon gives you** (a snapshot, a result, a menu state). Nothing to do.
- **New values in a type you pass in**, such as a new `IconName` or `TextAlignment`. Code that passes values keeps working. A `switch` that lists every value, or a `Record<TextAlignment, …>`, gets a type error that points at the new value: add a branch for it.
- **New UI texts in `Messages`.** A translation typed as a complete `Messages` would miss the new texts. Start from English instead (`{ ...en, … }`, see [Translations](./accessibility#translations)), and new texts show in English until you translate them.

## What it does not cover

- **`editor.pm`**, the ProseMirror view and state. It follows ProseMirror's own releases.
- **Anything marked `@experimental`** in its docs, now `@writeon/advanced/embed`. It can change in a minor; the changelog says so. Stored documents are still covered.
- **Anything marked `@internal`**, and imports of files inside a package (`@writeon/core/dist/…`) instead of its entry points.
- **The markup of the editing UI**: toolbar, menus and popovers, except the styling hooks above. Style them through the CSS variables.
- **Bug fixes.** When behaviour does not match the docs, a patch fixes the behaviour, even if some code relied on it.

## Deprecations

A minor release can deprecate an API; the next major removes it at the earliest. A deprecated API:

- is marked `@deprecated` with what to use instead, so your editor shows it crossed out;
- warns once in the console when it is first used;
- is listed in the changelog of the release that deprecates it and in the upgrade guide of the major.

## Versions and support

- **One version for all packages.** Every `@writeon/*` package is released together with the same version number; use the same version of each.
- **What changed** in each version is on the [Releases](../releases) page (breaking changes, deprecations, new features, fixes); the highlights with examples are in [What’s new](./whats-new). Each major has an upgrade guide.
- **The latest major gets every fix.** When a new major comes out, the previous one gets security fixes for 6 months more, then none. 0.x is no longer supported.
- **Release candidates** (such as `2.0.0-rc.0`) are published under the `rc` npm tag, so `npm install` does not pick them up.

## Browsers

Writeon supports browsers released in the last two years: Chrome, Edge, Firefox and Safari, on desktop, Android and iOS. Every change runs the end-to-end tests in current Chromium, Firefox and WebKit, and on emulated Android and iPhone screens.

`<writeon-editor>` needs form-associated custom elements: Chrome and Edge 77, Firefox 98, Safari 16.4 or later.

Dropping a browser that is still within the two years is a breaking change.

## Node.js

`@writeon/html`, `@writeon/markdown` and `@writeon/server` run on the server without a DOM, on the maintained LTS versions of Node.js: 22, 24 and 26, all tested on every change. The packages are ES modules only: load them with `import`.

A major release of Writeon may drop a Node.js version that has reached its end of life.
