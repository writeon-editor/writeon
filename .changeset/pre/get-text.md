---
"@writeon/core": minor
"@writeon/element": patch
---

- `editor.getText()`: the document as plain text, with a blank line between blocks (`blockSeparator` to change it), for example to count words. A line break is `\n` (also in text copied to the clipboard) and a mention is `@` and its label.
- `<writeon-editor>` warns in the console when it has a `value` attribute, which it does not read: put the value in a `<textarea>` inside it, or set the `value` property.
