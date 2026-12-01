---
"@writeon/element": patch
---

A CDN build in one file (`dist/cdn/writeon-editor.js`) for pages without a build step. The fallback `<textarea>` now stays in the element, hidden and out of the form, holding the current value: a copy of the page (Turbo's cache, back navigation) starts with the edited text instead of an empty editor.
