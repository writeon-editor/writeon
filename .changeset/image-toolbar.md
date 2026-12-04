---
"@writeon/kit": minor
"@writeon/ui": minor
---

An image toolbar. In the default kit, a toolbar appears above the selected image (below it when there is no room): Edit image…, Original size, 75%, 50%, 25% (the current one pressed) and Delete image. It hides while a handle is dragged, works from the keyboard (`Alt-F10` in, arrows, `Escape` back to the editor) and also shows on touch screens; `imageToolbar: false` leaves it out.

- `@writeon/ui`: `createBubbleMenu(editor, { node: 'image' })` (and `useBubbleMenu` in React and Vue) opens for a selected node of that type, placed at the node, instead of for selected text. A press in the editor after Escape shows a bubble again, even on the same selection. New message `imageDelete` (en, uz, ru).
