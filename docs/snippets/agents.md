## Rich text editor: Writeon

This project uses Writeon (`@writeon/*`), a headless rich text editor on ProseMirror.
Full documentation for the installed version: `node_modules/@writeon/core/llms-full.txt`
(index: `llms.txt` next to it; also on the docs site). Read it before writing editor code;
do not guess the API. Error messages say how to fix the mistake: follow them.

Packages: `@writeon/core` (editor, `/presets`, `/commands`, `/extension`),
`@writeon/react`, `@writeon/vue`, `@writeon/ui` (headless controllers),
`@writeon/kit` (ready-made UI, `/react`, `/vue`, `/advanced`),
`@writeon/advanced` (+ `/schema`), `@writeon/html`, `@writeon/markdown`,
`@writeon/server`, `@writeon/element` (`<writeon-editor>` web component for HTML forms).

Rules:
- Store the document as JSON: `editor.getJSON()` (`DocJSON`). HTML and Markdown are
  derived from it (`toHTML`, `toMarkdown`), never the other way round.
- Define the extensions once, in one shared array, and use the same array in the
  editor, in `@writeon/server` and in `@writeon/html` / `@writeon/markdown`.
- Never trust what the browser sends: on the server, `validate(body, { extensions })`
  first, save `result.doc`, render with `toSafeHTML(result.doc, { extensions })`.
- Every editor needs `label` (a string or `{ labelledBy }`): it names the field for
  screen readers.
- Commands are factories: `editor.run(toggleBold())`, `editor.can(toggleBold())`;
  several in one undo step with `editor.transaction((tx) => { … })`.
- Advanced features: include `advancedSchema()` in the extensions from the start;
  load the behaviour later with `editor.enable(() => import('@writeon/advanced'))`,
  or use the kit's `<Advanced>` / `mountAdvanced()`.
- `editor.pm` (raw ProseMirror) is not a stable API; prefer commands, snapshots
  (`getSnapshot()`, `subscribe()`) and extensions (`defineExtension`).
- Save with `debounce()` from `@writeon/core` and call `.flush()` on `pagehide`.
