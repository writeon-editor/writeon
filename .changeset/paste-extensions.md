---
"@writeon/html": minor
"@writeon/markdown": minor
---

Add opt-in paste extensions. `officePaste()` (from `@writeon/html`) turns Microsoft Word's `mso-list` paragraphs into real nested lists. `markdownPaste()` (from `@writeon/markdown/paste`) formats plain-text Markdown on paste; its parser loads in the background on first focus, so it adds about 0.6 KB to the main bundle. Paste-as-plain-text and pastes that carry HTML are left alone.
