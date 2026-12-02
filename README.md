<h1>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/public/logo-dark.png">
    <img src="docs/public/logo-light.png" alt="Writeon" height="64">
  </picture>
</h1>

Framework-agnostic, headless, accessible rich text editor built on ProseMirror.

[Documentation](https://writeon.kamgapir.uz) · [npm](https://www.npmjs.com/org/writeon)

> **Status:** stable, 1.0. Semantic versioning as described on the [Stability](https://writeon.kamgapir.uz/guide/stability) page; coming from 0.x, see [Upgrading to 1.0](https://writeon.kamgapir.uz/guide/upgrade-1). Every change: [Releases](https://writeon.kamgapir.uz/releases).

- **Headless** — no styles imposed; bring your own UI or use a kit.
- **Framework-agnostic** — plain TypeScript core with thin React and Vue adapters; [Svelte, Angular and others](https://writeon.kamgapir.uz/guide/frameworks) need no adapter; [`<writeon-editor>`](https://writeon.kamgapir.uz/guide/element) is a form-ready web component for Blade, Twig and plain HTML.
- **Accessible** — WCAG 2.2 AA is a design goal, not an afterthought.
- **Small** — tree-shakable functions; advanced features load lazily.
- **Safe** — `@writeon/server` validates and sanitizes documents on the backend.

## Documentation

The guide, recipes, a live demo and the API reference are in [`docs/`](./docs) (VitePress), in English, Uzbek and Russian. Every code sample there is type-checked, and the API reference is generated from JSDoc.

```sh
pnpm docs:dev     # http://localhost:5183
pnpm docs:build   # also writes llms.txt, llms-full.txt and a .md copy of every page
```

## Examples

Two playgrounds with Tailwind CSS: a toolbar with ARIA toolbar semantics, live `DocJSON`, and the HTML that `@writeon/server` would produce. Both use the library sources directly, so library edits show up instantly.

```sh
pnpm --filter example-react dev   # http://localhost:5181
pnpm --filter example-vue dev     # http://localhost:5182
```

## Name

The project's name is in [`brand.json`](./brand.json). The docs read it from there; npm scopes
and import paths cannot, so `pnpm rebrand` writes it everywhere else: move the current name to
`"previous"`, set the new one, run `pnpm rebrand` and `pnpm install`. `pnpm check` fails while a
previous name is still used anywhere.

## Author

[Ma'ruf Sheraliyev](https://github.com/mfs1011)

## License

[MIT](./LICENSE)

## Development

Working on Writeon itself requires Node.js 20.19+ and pnpm (version pinned in `package.json`). Apps that use the packages can install them with any package manager (npm, pnpm, yarn, bun).

```sh
pnpm install
pnpm check        # lint, typecheck, test, build, bundle size
```

| Command                     | What it does                                                                                                           |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `pnpm build`                | Build every package with tsdown                                                                                        |
| `pnpm test`                 | Run unit tests (Vitest)                                                                                                |
| `pnpm e2e`                  | Browser tests: Chromium, Firefox, WebKit, phones (Playwright + axe); first `pnpm --filter e2e exec playwright install` |
| `pnpm typecheck`            | Type-check every package                                                                                               |
| `pnpm lint` / `pnpm format` | Check / fix lint and formatting (Biome)                                                                                |
| `pnpm size`                 | Check bundle size budgets (size-limit)                                                                                 |
| `pnpm docs:dev`             | Run the documentation site                                                                                             |
| `pnpm changeset`            | Describe a change for the next release                                                                                 |
