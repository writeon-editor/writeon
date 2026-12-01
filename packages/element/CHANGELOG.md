# @writeon/element

## 0.1.0

### Minor Changes

- 1f9f535: New package: `<writeon-editor>`, a form-associated web component. A `<textarea>` inside is the field until the element starts (and if JavaScript does not load), the form submits HTML or JSON, the original value is submitted unchanged until the user edits, and `required`, reset, disabled fieldsets and `<label for>` work like a textarea.

### Patch Changes

- 6c7b199: A CDN build in one file (`dist/cdn/writeon-editor.js`) for pages without a build step. The fallback `<textarea>` now stays in the element, hidden and out of the form, holding the current value: a copy of the page (Turbo's cache, back navigation) starts with the edited text instead of an empty editor.
