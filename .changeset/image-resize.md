---
"@writeon/advanced": minor
"@writeon/kit": minor
"@writeon/ui": minor
---

Resize images. `imageResize()` adds handles at the corners and sides of the selected image: drag one to resize, keeping the proportions, up to the image's natural width and the editor's width. The size is shown while dragging ("320 × 240 · 80%"), it snaps to 100/75/50/25% of the natural width (Alt drags freely), and a double-click on a handle restores the natural size. The document changes once, on release (one undo step), and Escape cancels. `resizeImage(scale)` sizes the selected image to a part of its natural size (`1` original, `0.5` half), and `activeImageScale(editor)` returns the current one, for menus that keyboard users can reach. Only `width` and `height` change, so stored documents and the HTML output stay the same.

- `@writeon/kit`: `<Advanced>` / `mountAdvanced()` turns on the handle (`imageResize: false` leaves it out), and while an image is selected the toolbar's Image button opens a menu: Edit image…, Original size, 75%, 50%, 25%.
- `@writeon/ui`: new messages `imageOptions`, `imageOriginalSize` and `imageScale` (en, uz, ru).
