# Working on Writeon

Instructions for AI coding agents (and people) working **on this repository**. For using Writeon
in an app, see `docs/guide/ai.md` instead.

Writeon is a headless, accessible rich text editor on ProseMirror: a pnpm + TypeScript monorepo,
published as `@writeon/*` on npm, docs at https://writeon.kamgapir.uz (VitePress, en/uz/ru).

## Layout

| Path                                  | What                                                                                                        |
| ------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `packages/core`                       | `createEditor`, extensions, `basic()` preset, commands, `DocJSON` + `schemaVersion` migrations              |
| `packages/advanced`                   | task list, code block, image + upload, table, mention, embed, formatting; `/schema` is the eager node types |
| `packages/html`, `markdown`, `server` | `toHTML`/`fromHTML`, Markdown, `validate`/`toSafeHTML`                                                      |
| `packages/ui`                         | headless controllers (toolbar, menu, link popover, bubble, suggestions, image dialog, tooltip)              |
| `packages/react`, `vue`               | adapters + UI hooks                                                                                         |
| `packages/kit`                        | ready-made UI (`mountToolbar`, `/advanced`, `/react`, `/vue`, `style.css`)                                  |
| `packages/element`                    | `<writeon-editor>` form-associated web component; `dist/cdn/` single-file CDN build                         |
| `examples/`                           | react, vue, svelte, angular apps (built in CI; svelte/angular are on the docs pages)                        |
| `e2e/`                                | Playwright: `fixture/` pages on :5190, examples on :5184/:5185                                              |
| `docs/`                               | VitePress; `snippets/` (type-checked code shown on pages), `uz/`, `ru/`                                     |
| `scripts/`                            | repo checks: `publish-exports`, `pack-smoke`, `rebrand`, `docs-i18n`, `css-size`                            |

The workspace resolves `@writeon/*` to TypeScript sources through the `@writeon/source` export
condition (tsconfig `customConditions`, Vite `resolve.conditions`, Vitest aliases). Published
packages do not have it (see `publishConfig.exports`).

## Commands

```sh
pnpm install
pnpm check        # lint, publish-exports, rebrand, docs i18n, typecheck, unit tests, build, size
pnpm e2e          # Playwright, all browsers (needs `pnpm build` of packages for the Angular example)
pnpm pack:smoke   # pack every package, install into a temp app, run in plain Node
pnpm docs:dev
```

**Before every push: `pnpm check` and `pnpm e2e` must pass.**

## Rules

- **Every change to a published package needs a changeset** (`pnpm changeset`). 0.x: a new API
  is `minor`, a fix is `patch`.
- **Changed `exports` in a package.json?** Run `node scripts/publish-exports.mjs` (CI checks it).
- **Changed an English docs page?** Update `docs/uz/…` and `docs/ru/…`, then
  `node scripts/docs-i18n.mjs --stamp <translated files>`.
- **New or changed comment in `docs/snippets/*` or a shown example file?** Add its translation to
  `docs/snippets/i18n/{uz,ru}.json` (the docs build fails on a missing one).
- **New schema node or mark?** Add it to `packages/element/src/everything.fixture.ts` (round-trip
  and PHP sanitizer tests fail otherwise) and to `docs/snippets/sanitizer.php` if it adds tags.
- **Bundle budgets** are in `.size-limit.json` (core + basic is close to its 75 KB limit).
- Accessibility is a feature: every UI change keeps keyboard support and ARIA; e2e runs axe.
- Errors start with `[writeon]` and say how to fix the mistake.
- Never weaken a test to make it pass; find the cause (see the WebKit menu fix in git history).
- Pin new dependencies to versions at least ~2 weeks old (pnpm `minimumReleaseAge` rejects new ones).
- Biome formats code; it must not touch `docs/**/*.md` or `CHANGELOG.md`.

## Releases

`changesets/action` opens a "Version Packages" PR. Merging it publishes to npm with **trusted
publishing (OIDC)**, no token. A bot-made PR does not trigger CI: push an empty commit to
`changeset-release/main`. A **new package** cannot be published by OIDC until it exists on npm:
publish a `0.0.0` placeholder by hand, `npm trust github @writeon/<name> --repo
writeon-editor/writeon --file release.yml --allow-publish -y`, then deprecate the placeholder.
New versions can take ~5 minutes to show on the registry.

## Roadmap

Done: core, advanced features, headless UI, adapters, kit, docs (3 languages, llms.txt), e2e,
release pipeline, `isDestroyed`, framework guide (Svelte/Angular examples), `<writeon-editor>`
with CDN build and a tested PHP sanitizer config.

Now: **the road to 1.0** (agreed):

1. API reports: each package's public `.d.ts` committed under `api/`, CI fails when they drift.
2. Stability policy page: what semver covers (TS API, `DocJSON`, `toHTML` output, kit CSS
   variables and classes, element attributes), what not (`editor.pm`, `@experimental`); every
   1.x reads every stored document since 0.1.0; deprecate in a minor, remove in a major;
   supported browsers and Node.
3. API review of all exports: list proposals first, the maintainer chooses, then change.
4. `1.0.0-rc.0` (changesets pre mode), tried in real projects, then `1.0.0`.

Later or on demand: official Svelte/Angular adapters, perf benchmark, AI eval suite, code
highlighting, testing on real phones.
