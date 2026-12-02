---
"@writeon/ui": minor
"@writeon/kit": minor
"@writeon/react": minor
---

API review before 1.0:

- `@writeon/ui`: `format()` is renamed to `formatMessage()`; `format()` still works, warns once, and is removed in 1.0. New `@writeon/ui/locales/en`, so every language loads the same way (`import(\`@writeon/ui/locales/${lang}\`)`). Heading levels are typed `HeadingLevel`.
- `@writeon/react` (breaking in 0.x): `useToolbar()` returns the toolbar state as fields (`toolbar.active`, `toolbar.enabled`, `toolbar.focusId`) like the other hooks, instead of `toolbar.state`.
- `@writeon/kit`: `exclude` takes the typed toolbar item ids, `headingLevels` the `HeadingLevel` type.
