---
description: "Let people resize images: a drag handle, sizes in a menu for the keyboard, and the same size on your site."
---

# Image sizes

An image node stores `width` and `height` in pixels. They are the size the image is shown at, not the file's size: the file is never changed. Resizing only changes these two numbers, so it works with every upload and every stored document.

| How | For | What it does |
| --- | --- | --- |
| Drag handle (`imageResize()`) | mouse, touch, pen | Drag the dot at the corner of the selected image |
| `resizeImage(scale)` in a menu | keyboard, and anyone | Original size, 75%, 50%, 25% of the natural size |
| `updateImage({ width, height })` | your own UI | Any size you compute |

## With the kit

Nothing to add: `<Advanced>` / `mountAdvanced()` turns on the drag handle, and the toolbar's Image button becomes a menu while an image is selected:

- **Edit image…** opens the dialog (address and alternative text).
- **Original size**, **75%**, **50%**, **25%** size the image to that part of its natural size. The current size is checked; after a free drag, none is.

The button's accessible name says the current size ("Image options: 50%"). With no image selected, the button adds one, as before.

To keep the menu but turn the handle off (for example, sizes chosen only from your presets), pass `imageResize: false`:

```tsx
<Advanced editor={editor} imageResize={false} />
```

The texts are in `Messages` (`imageOptions`, `imageOriginalSize`, `imageScale` with `{percent}`), translated in `uz` and `ru`.

## Dragging the handle

- Select the image (click it), then drag the dot at its bottom corner (bottom left in right-to-left text). The proportions are kept.
- The image follows the pointer; the document changes once, on release. One `Mod-z` undoes the whole resize.
- The width stays between `minWidth` (default 32 pixels) and the smaller of the image's natural width and the editor's width, so an image is never stretched past its pixels.
- `Escape` during a drag cancels it.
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

### Styling the handle

`imageResize()` renders the selected image as:

```html
<div class="writeon-image ProseMirror-selectednode" contenteditable="false">
  <img src="…" alt="…" width="400" height="300">
  <span class="writeon-image-handle" aria-hidden="true"></span>
</div>
```

`data-resizing` is on the wrapper during a drag. The kit's `style.css` has these rules; without it, write your own:

```css
.writeon-image { position: relative; width: fit-content; max-width: 100%; }
.writeon-image img { display: block; max-width: 100%; height: auto; }
.writeon-image-handle {
  display: none;
  position: absolute; inset-inline-end: -7px; bottom: -7px;
  width: 14px; height: 14px; border-radius: 50%;
  background: royalblue; cursor: nwse-resize;
  touch-action: none; /* a drag, not a scroll, on touch screens */
}
[contenteditable="true"] .ProseMirror-selectednode > .writeon-image-handle,
.writeon-image[data-resizing] > .writeon-image-handle { display: block; }
```

The handle is hidden from screen readers (`aria-hidden`) and is not a Tab stop: focus stays in the editor. That is why keyboard users need the sizes in a menu.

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
