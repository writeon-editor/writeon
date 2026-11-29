---
"@writeon/ui": minor
"@writeon/react": minor
"@writeon/vue": minor
---

Add `createBubbleMenu()` (and `useBubbleMenu()` for React and Vue): a toolbar that appears next to selected text. It shows for text selections in a focused, editable editor once the pointer has finished selecting, is reached with Alt-F10 and left with Escape (focus and selection return to the editor), and gives a Floating UI–compatible `reference` for positioning. New `focusin`/`focusout` UI events.
