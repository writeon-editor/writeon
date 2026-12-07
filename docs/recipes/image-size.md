---
description: "Let people resize images: handles at the corners and sides, sizes in a menu for the keyboard, and the same size on your site."
---

# Image sizes

An image node stores `width` and `height` in pixels. They are the size the image is shown at, not the file's size: the file is never changed. Resizing only changes these two numbers, so it works with every upload and every stored document.

| How | For | What it does |
| --- | --- | --- |
| Handles (`imageResize()`) | mouse, touch, pen | Drag a corner or a side of the selected image |
| `resizeImage(scale)` in a menu | keyboard, and anyone | Original size, 75%, 50%, 25% of the natural size |
| `updateImage({ width, height })` | your own UI | Any size you compute |

## With the kit

Nothing to add: `<Advanced>` / `mountAdvanced()` turns on the handles, and the toolbar's Image button becomes a menu while an image is selected:

- **Edit image…** opens the dialog (address and alternative text).
- **Original size**, **75%**, **50%**, **25%** size the image to that part of its natural size. The current size is checked; after a free drag, none is.

The button's accessible name says the current size ("Image options: 50%"). With no image selected, the button adds one, as before.

**The image toolbar.** A small toolbar also appears above the selected image (below it when there is no room above): **Edit image…** (pencil), **Original size**, **75%**, **50%**, **25%** (the current one pressed) and **Delete image** (bin).

- It hides while you drag a handle and comes back on release, placed at the new size.
- **Keyboard:** `Alt-F10` moves focus into it, arrow keys move between buttons, `Escape` goes back to the editor with the image still selected. Screen readers hear a toolbar named "Image options".
- It shows on touch screens too (the text bubble does not: phones have their own menu for selected text).
- `imageToolbar: false` leaves it out.

To keep the menu but turn the handles off (for example, sizes chosen only from your presets), pass `imageResize: false`:

::: code-group

```tsx [React]
<Advanced editor={editor} imageResize={false} />
```

```vue [Vue]
<Advanced :editor="editor" :imageResize="false" />
```

:::

The texts are in `Messages` (`imageOptions`, `imageOriginalSize`, `imageScale` with `{percent}`, `imageDelete`), translated in `uz` and `ru`.

## Dragging the handles

Select the image (click it): a handle appears at each corner and on the left and right sides.

- **Any handle resizes, keeping the proportions.** Dragging outwards makes the image wider, inwards narrower. A corner follows whichever direction you moved further, across or up and down; a side follows the pointer across.
- **The size is shown while you drag:** "320 × 240 · 80%" (pixels, and the part of the image's natural width).
- **It snaps** to the original size and to 75%, 50% and 25% of it, and to the editor's width, when you come within 8 pixels. Hold `Alt` (`Option` on a Mac) to drag freely.
- **Double-click a handle** to go back to the original size.
- The image follows the pointer; the document changes once, on release. One `Mod-z` undoes the whole resize. `Escape` during a drag cancels it.
- The width stays between `minWidth` (default 32 pixels) and the smaller of the image's natural width and the editor's width, so an image is never stretched past its pixels.
- Nothing shows while the editor is read-only.

## Without the kit

Add `imageResize()` to the editor, and the sizes to your own menu with `resizeImage()`:

<<< @/snippets/image-resize.ts

`resizeImage(scale)` reads the natural size from the loaded image, so it needs the mounted editor: it returns `false` (and `editor.can()` says no) while no image is selected or the image is still loading. `activeImageScale(editor)` returns the current width as a part of the natural width, rounded to two decimals (`0.5`), or `null`; compare it with your scales to check the current one.

A menu with the same keyboard support and ARIA as the kit's:

::: code-group

<<< @/snippets/image-size-menu-react.tsx [React]

<<< @/snippets/ImageSizeMenu.vue [Vue]

:::

A toolbar next to the image, like the kit's, is a bubble for the image node: `createBubbleMenu(editor, { node: 'image' })` (`useBubbleMenu(editor, { node: 'image' })` in React and Vue). It opens while an image is selected, its `reference` is the image's box for your positioning code, and it has the same `Alt-F10` and `Escape` handling as the text bubble. Put a `createToolbar()` with `resizeImage()` items inside it.

### Styling the handles

`imageResize()` renders the selected image as:

```html
<div class="writeon-image ProseMirror-selectednode" contenteditable="false">
  <img src="…" alt="…" width="400" height="300">
  <span class="writeon-image-size" aria-hidden="true">320 × 240 · 80%</span>
  <span class="writeon-image-handle" data-handle="nw" aria-hidden="true"></span>
  <!-- ne, sw, se (corners), w, e (sides) -->
</div>
```

`data-resizing` is on the wrapper during a drag (its value is the handle: `se`, `w`…). The kit's `style.css` has these rules; without it, write your own:

```css
.writeon-image { position: relative; width: fit-content; max-width: 100%; }
.writeon-image img { display: block; max-width: 100%; height: auto; }
.writeon-image-handle {
  display: none;
  position: absolute; width: 14px; height: 14px; border-radius: 50%;
  background: royalblue;
  touch-action: none; /* a drag, not a scroll, on touch screens */
}
.writeon-image-handle[data-handle="nw"] { top: -7px; left: -7px; cursor: nwse-resize; }
.writeon-image-handle[data-handle="ne"] { top: -7px; right: -7px; cursor: nesw-resize; }
.writeon-image-handle[data-handle="sw"] { bottom: -7px; left: -7px; cursor: nesw-resize; }
.writeon-image-handle[data-handle="se"] { bottom: -7px; right: -7px; cursor: nwse-resize; }
.writeon-image-handle:is([data-handle="w"], [data-handle="e"]) {
  top: 50%; width: 8px; height: 32px; transform: translateY(-50%); cursor: ew-resize;
}
.writeon-image-handle[data-handle="w"] { left: -4px; }
.writeon-image-handle[data-handle="e"] { right: -4px; }
[contenteditable="true"] .ProseMirror-selectednode > .writeon-image-handle,
.writeon-image[data-resizing] > .writeon-image-handle { display: block; }

.writeon-image-size {
  display: none;
  position: absolute; top: 8px; right: 8px; padding: 2px 8px;
  background: rgb(0 0 0 / 0.75); color: #fff; font-size: 12px;
  pointer-events: none;
}
.writeon-image[data-resizing] > .writeon-image-size { display: block; }
```

The handles and the size are hidden from screen readers (`aria-hidden`) and are not Tab stops: focus stays in the editor. That is why keyboard users need the sizes in a menu.

## The same size on your site

The HTML has the size as attributes, the same as before resizing:

```html
<img src="/uploads/cat.png" alt="A cat" width="200" height="150">
```

With these, the browser reserves the space before the image loads, so the page does not jump. Add this CSS where you show documents, so a wide image still fits a phone screen and keeps its proportions:

```css
.article img { max-width: 100%; height: auto; }
```

Without `height: auto`, an image narrowed by `max-width` keeps its `height` attribute and looks squashed.

On the server, `validate()` accepts `width` and `height` as whole numbers from 1 to 20000 (or `null`) and reports anything else in `removed` (`invalid-attr`). The PHP sanitizer config in [Web component](../guide/element#security-sanitize-on-the-server) keeps both attributes on `<img>`.
