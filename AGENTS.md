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
| `scripts/`                            | repo checks: `publish-exports`, `pack-smoke`, `api-report`, `rebrand`, `docs-i18n`, `css-size`              |
| `api/`                                | generated public API of each package (`.d.ts` text); CI fails when it drifts from the build                 |

The workspace resolves `@writeon/*` to TypeScript sources through the `@writeon/source` export
condition (tsconfig `customConditions`, Vite `resolve.conditions`, Vitest aliases). Published
packages do not have it (see `publishConfig.exports`).

## Commands

```sh
pnpm install
pnpm check        # lint, publish-exports, rebrand, docs i18n, typecheck, unit tests, build, API reports, size
pnpm e2e          # Playwright, all browsers (needs `pnpm build` of packages for the Angular example)
pnpm pack:smoke   # pack every package, install into a temp app, run in plain Node
pnpm api          # rewrite api/*.d.ts after `pnpm build`
pnpm docs:dev
```

**Before every push: `pnpm check` and `pnpm e2e` must pass.**

## Rules

- **Every change to a published package needs a changeset** (`pnpm changeset`). All `@writeon/*`
  packages share one version (`fixed` in `.changeset/config.json`). The bump is the category on
  the Releases page: `major` = breaking (say how to update), `minor` = new, `patch` = fix. A
  deprecation is a separate changeset whose text starts with `Deprecated:`.
- **A minor or major release gets a section in `docs/*/guide/whats-new.md`** (highlights with
  examples, en/uz/ru), in a PR before its Version PR is merged. The Releases page
  (`docs/scripts/releases.mjs`) is generated from the changelogs at docs build time.
- **Changed the public API?** `pnpm build && pnpm api`, read the diff of `api/` (is every change
  intended?), and commit it with the change. CI fails when `api/` is out of date.
- **Changed `exports` in a package.json?** Run `node scripts/publish-exports.mjs` (CI checks it).
- **Changed an English docs page?** Update `docs/uz/…` and `docs/ru/…`, then
  `node scripts/docs-i18n.mjs --stamp <translated files>`.
- **Linking to a heading** (`page#anchor`)? The docs build fails on an anchor that does not exist
  (`docs/scripts/anchors.mjs`); VitePress makes `node'ga` into `node-ga` and `ё` into `е`, so
  copy the id from the built page.
- **New or changed comment in `docs/snippets/*` or a shown example file?** Add its translation to
  `docs/snippets/i18n/{uz,ru}.json` (the docs build fails on a missing one).
- **A live example on a docs page:** `docs/snippets/demo-<name>.ts` exports `html` (the markup it
  needs) and a default `demo(page, messages)` that returns a clean-up function; on the page,
  `<Demo name="<name>">` wraps `<<< @/snippets/demo-<name>.ts` (uz/ru: the `l10n` copy). The same
  file runs in the Result tab and is shown in the Code tab, and it is type-checked.
- **New schema node or mark?** Add it to `packages/element/src/everything.fixture.ts` (round-trip
  and PHP sanitizer tests fail otherwise) and to `docs/snippets/sanitizer.php` if it adds tags.
  After it is published, add a document with it to `packages/element/src/stored/`, made with the
  npm release (see `stored.test.ts`).
- **Stored documents are forever** (`docs/guide/stability.md`). Never edit
  `packages/element/src/stored/*.{json,html}` (`stored/1.x/` is what 1.x renders; see `stored.test.ts`); a change to the format needs a `schemaVersion` bump and a
  migration in `packages/core/src/migrate.ts`, and those fixtures must keep passing.
- **Bundle budgets** are in `.size-limit.json` (core + basic is close to its 75 KB limit).
- Accessibility is a feature: every UI change keeps keyboard support and ARIA; e2e runs axe.
- Errors start with `[writeon]` and say how to fix the mistake.
- **API shape:** a function that reads input and reports what it did not keep returns the result
  and a list (`validate()` → `{ doc, removed }`, `inspectHTML()` → `{ doc, dropped }`); callbacks
  (`onChange`, `onError`) are only for events over time. A report lists everything, each item
  marked (`code` / `kind`) so the caller filters; it never hides an item as unimportant.
- **One prefix, `writeon-`,** for CSS classes and variables (`.writeon-root`, `--writeon-*`), data
  attributes, element ids and globals. `node scripts/rebrand.mjs --check` (in `check`) fails on the
  old `rte-`/`mfsv` names; `brand.json` lists them.
- **Adding to a type in a minor** is allowed as the stability page lists ("Types in a minor
  release"): new optional options, new fields in returned objects, new values in a union you pass
  in, new `Messages` texts (with en, uz and ru). Never a new required option or parameter.
- **Renaming or removing a public API** (from 1.0, in a minor): keep the old name as a wrapper
  marked `@deprecated` that warns once with `console.warn('[writeon] … is renamed to …')`, and
  remove it in the next major (as `editor.enable()` → `extend()` was done in 0.x, git history).
- Never weaken a test to make it pass; find the cause (see the WebKit menu fix in git history).
- **Updating `@playwright/test`?** Change the e2e container image in `.github/workflows/ci.yml`
  (`mcr.microsoft.com/playwright:v<version>-noble`) in the same PR; CI fails when they differ.
- Pin new dependencies to versions at least ~2 weeks old (pnpm `minimumReleaseAge` rejects new ones).
- Biome formats code; it must not touch `docs/**/*.md` or `CHANGELOG.md`.

## Releases

`changesets/action` opens a "Version Packages" PR (all `@writeon/*` at one version). Merging it publishes to npm with **trusted
publishing (OIDC)**, no token. A bot-made PR does not trigger CI: push an empty commit to
`changeset-release/main`. A **new package** cannot be published by OIDC until it exists on npm:
publish a `0.0.0` placeholder by hand, `npm trust github @writeon/<name> --repo
writeon-editor/writeon --file release.yml --allow-publish -y`, then deprecate the placeholder.
New versions can take ~5 minutes to show on the registry. The workflow uses `changesets/action@v2`
(v1 does not work with Changesets CLI v3).

`main` is protected by the ruleset "Protect main" (no direct push, no force-push, no deletion;
changes go through a pull request with the `check` and `e2e` checks passing).

## Roadmap

Done: core, advanced features, headless UI, adapters, kit, docs (3 languages, llms.txt), e2e,
release pipeline, `isDestroyed`, framework guide (Svelte/Angular examples), `<writeon-editor>`
with CDN build and a tested PHP sanitizer config.

Done: **1.0** (API reports in `api/`, stability policy and stored-document fixtures, API review,
the `writeon-` prefix, `getText()`, `inspectHTML()`, justify, one version for all packages,
Releases and What's new pages). Tried in two real EPA Market admins (Next.js + Tiptap HTML,
Vue + PrimeVue/Quill HTML) before release.

Next, **1.1** (agreed, each additive; design format and security first, then code):

1. Done: kit toolbar font, colour and alignment menus; image resize (`imageResize()` handle,
   `resizeImage()` sizes in the kit's Image menu and image toolbar; `width`/`height` already meant
   the display size).
2. Done: highlight (background colour) mark from a palette (`highlight()`, `<mark data-highlight>`,
   `Mod-Shift-h`, kit menu).
3. Done: video node `@writeon/advanced/video` (`video()`, `defineVideoProvider()`, YouTube/Vimeo
   built in; stores provider + id, never an address; `validate()`, PHP sanitizer, CSP), and the
   kit's Video button, dialog, `/` item and video toolbar (`createVideoDialog()`; the kit's
   `video-ui` chunk loads only with `video()`, and the element's CDN build stubs it out).
4. Done for the guide: live examples (`<Demo name>` runs `docs/snippets/demo-<name>.ts` and shows
   it in a Code tab) and a pass for beginners over every guide page.

After 1.1 (moved out to release sooner): the same pass over the recipes (the `custom-extension`
example mark `highlight` must be renamed, it clashes with `highlight()`).

Then on demand: reading Tiptap JSON; moving from Quill (an adapter for Quill HTML: lists in
`<ol>` with `data-list`, `ql-align-*`, `ql-code-block`, `ql-video`, or a recipe).

Later or on demand: official Svelte/Angular adapters, perf benchmark, AI eval suite, code
highlighting, testing on real phones.
