---
"@mfsv-rte/ui": minor
"@mfsv-rte/react": minor
"@mfsv-rte/vue": minor
---

Add `createImageDialog()` (and `useImageDialog()` for React and Vue): an accessible modal dialog to add an image by address or edit the selected image. Focus moves in and is trapped, Escape closes, focus returns to the editor; alt text is required unless the image is marked decorative (`alt=""`). New messages in en/uz/ru. `applyProps()` now sets `checked` as a property.
