## Rich text editor: mfsv-rte

This project uses mfsv-rte (`@mfsv-rte/*`), a headless rich text editor on ProseMirror.
Full documentation for the installed version: `node_modules/@mfsv-rte/core/llms-full.txt`
(index: `llms.txt` next to it; also on the docs site). Read it before writing editor code;
do not guess the API. Error messages say how to fix the mistake: follow them.

Packages: `@mfsv-rte/core` (editor, `/presets`, `/commands`, `/extension`),
`@mfsv-rte/react`, `@mfsv-rte/vue`, `@mfsv-rte/ui` (headless controllers),
`@mfsv-rte/kit` (ready-made UI, `/react`, `/vue`, `/advanced`),
`@mfsv-rte/advanced` (+ `/schema`), `@mfsv-rte/html`, `@mfsv-rte/markdown`,
`@mfsv-rte/server`.

Rules:
- Store the document as JSON: `editor.getJSON()` (`DocJSON`). HTML and Markdown are
  derived from it (`toHTML`, `toMarkdown`), never the other way round.
- Define the extensions once, in one shared array, and use the same array in the
  editor, in `@mfsv-rte/server` and in `@mfsv-rte/html` / `@mfsv-rte/markdown`.
- Never trust what the browser sends: on the server, `validate(body, { extensions })`
  first, save `result.doc`, render with `toSafeHTML(result.doc, { extensions })`.
- Every editor needs `label` (a string or `{ labelledBy }`): it names the field for
  screen readers.
- Commands are factories: `editor.run(toggleBold())`, `editor.can(toggleBold())`;
  several in one undo step with `editor.transaction((tx) => { … })`.
- Advanced features: include `advancedSchema()` in the extensions from the start;
  load the behaviour later with `editor.enable(() => import('@mfsv-rte/advanced'))`,
  or use the kit's `<Advanced>` / `mountAdvanced()`.
- `editor.pm` (raw ProseMirror) is not a stable API; prefer commands, snapshots
  (`getSnapshot()`, `subscribe()`) and extensions (`defineExtension`).
- Save with `debounce()` from `@mfsv-rte/core` and call `.flush()` on `pagehide`.
