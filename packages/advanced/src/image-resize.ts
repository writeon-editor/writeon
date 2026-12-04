import type { Command, Editor } from '@writeon/core'
import { defineExtension, type Extension } from '@writeon/core/extension'
import { DOMSerializer, type Node as PMNode } from 'prosemirror-model'
import { type EditorState, NodeSelection, Plugin } from 'prosemirror-state'
import type { EditorView, NodeView } from 'prosemirror-view'

/** Options for `imageResize()`. */
export interface ImageResizeOptions {
  /** Narrowest width a drag can make, in pixels. Default 32. */
  minWidth?: number
}

const selectedImage = (state: EditorState): NodeSelection | null =>
  state.selection instanceof NodeSelection && state.selection.node.type.name === 'image'
    ? state.selection
    : null

/** The `<img>` of the image at `pos` as the editor shows it, with or without `imageResize()`. */
function imageElement(view: EditorView, pos: number): HTMLImageElement | null {
  const dom = view.nodeDOM(pos)
  if (!dom || dom.nodeType !== 1) return null
  const element = dom as HTMLElement
  return element.nodeName === 'IMG'
    ? (element as HTMLImageElement)
    : element.querySelector<HTMLImageElement>('img')
}

/** Natural size of a loaded image; null while it loads or when it failed. */
function naturalSize(image: HTMLImageElement | null): { width: number; height: number } | null {
  return image && image.naturalWidth > 0 && image.naturalHeight > 0
    ? { width: image.naturalWidth, height: image.naturalHeight }
    : null
}

const clampPixels = (value: number): number => Math.max(1, Math.min(20000, Math.round(value)))

/**
 * Size the selected image to a fraction of its natural size: `1` is the
 * original size, `0.5` half of it. Sets `width` and `height`, keeping the
 * proportions. Returns false when no image is selected, the editor is not
 * mounted or the image has not loaded yet (its natural size is unknown).
 * Requires `advancedSchema()`.
 *
 * @example
 * ```ts
 * editor.run(resizeImage(0.5)) // half of the original size
 * editor.run(resizeImage(1)) // original size
 * ```
 */
export function resizeImage(scale: number): Command {
  return (state, dispatch, view) => {
    const selection = selectedImage(state)
    if (!selection || !view || !(scale > 0)) return false
    const natural = naturalSize(imageElement(view, selection.from))
    if (!natural) return false
    const attrs = {
      ...selection.node.attrs,
      width: clampPixels(natural.width * scale),
      height: clampPixels(natural.height * scale),
    }
    dispatch?.(state.tr.setNodeMarkup(selection.from, undefined, attrs))
    return true
  }
}

/**
 * The selected image's width as a fraction of its natural width, rounded to
 * two decimals (`1` original size, `0.5` half), or `null` when no image is
 * selected, it has no `width` or its natural size is not known yet. Compare it
 * with the values you pass to `resizeImage()` to mark the current size in a menu.
 *
 * @example
 * ```ts
 * const checked = activeImageScale(editor) === 0.5
 * ```
 */
export function activeImageScale(editor: Editor): number | null {
  const view = editor.pm.view
  const selection = selectedImage(editor.pm.state)
  if (!view || !selection) return null
  const width = selection.node.attrs.width as number | null
  const natural = naturalSize(imageElement(view, selection.from))
  if (width === null || !natural) return null
  return Math.round((width / natural.width) * 100) / 100
}

/** The editor's view of an image: the `<img>` plus a resize handle shown while it is selected. */
class ImageView implements NodeView {
  dom: HTMLElement
  private image: HTMLImageElement
  private handle: HTMLElement
  private drag: {
    pointer: number
    startX: number
    startWidth: number
    ratio: number
    min: number
    max: number
    sign: number
    width: number
  } | null = null

  constructor(
    private node: PMNode,
    private view: EditorView,
    private getPos: () => number | undefined,
    private minWidth: number,
  ) {
    const doc = view.dom.ownerDocument
    this.dom = doc.createElement('div')
    this.dom.className = 'writeon-image'
    this.dom.setAttribute('contenteditable', 'false')
    this.image = doc.createElement('img')
    this.handle = doc.createElement('span')
    this.handle.className = 'writeon-image-handle'
    // Pointer only: keyboard users size images with resizeImage() (the kit's Image menu).
    this.handle.setAttribute('aria-hidden', 'true')
    this.handle.addEventListener('pointerdown', this.start)
    // The image node is draggable; the handle is not a place to start dragging it.
    this.handle.addEventListener('dragstart', (event) => event.preventDefault())
    this.handle.addEventListener('mousedown', (event) => event.preventDefault())
    this.dom.append(this.image, this.handle)
    this.render()
  }

  /** Copy the node's output (with attributes other extensions add) onto the `<img>`. */
  private render(): void {
    const spec = this.node.type.spec.toDOM?.(this.node)
    if (!spec) return
    const { dom } = DOMSerializer.renderSpec(this.view.dom.ownerDocument, spec)
    const next = dom as HTMLElement
    for (const { name } of Array.from(this.image.attributes)) {
      if (!next.hasAttribute(name)) this.image.removeAttribute(name)
    }
    for (const { name, value } of Array.from(next.attributes)) {
      // Unchanged src is left alone, so the image does not reload.
      if (this.image.getAttribute(name) !== value) this.image.setAttribute(name, value)
    }
  }

  private start = (event: PointerEvent): void => {
    if (event.button !== 0 || !this.view.editable) return
    const natural = naturalSize(this.image)
    const box = this.image.getBoundingClientRect()
    if (!natural || box.width === 0) return
    event.preventDefault()
    const parent = this.dom.parentElement
    const available = parent ? parent.clientWidth : natural.width
    const rtl = getComputedStyle(this.dom).direction === 'rtl'
    const max = Math.max(this.minWidth, Math.min(natural.width, available))
    this.drag = {
      pointer: event.pointerId,
      startX: event.clientX,
      startWidth: box.width,
      ratio: natural.height / natural.width,
      min: Math.min(this.minWidth, max),
      max,
      // The handle is at the inline end: dragging it outwards makes the image wider.
      sign: rtl ? -1 : 1,
      width: box.width,
    }
    this.handle.setPointerCapture?.(event.pointerId)
    this.handle.addEventListener('pointermove', this.move)
    this.handle.addEventListener('pointerup', this.end)
    this.handle.addEventListener('pointercancel', this.cancel)
    this.view.dom.ownerDocument.addEventListener('keydown', this.escape, true)
    this.dom.setAttribute('data-resizing', '')
  }

  private move = (event: PointerEvent): void => {
    const drag = this.drag
    if (!drag || event.pointerId !== drag.pointer) return
    const width = drag.startWidth + (event.clientX - drag.startX) * drag.sign
    drag.width = Math.round(Math.max(drag.min, Math.min(drag.max, width)))
    // A live preview only; the document changes once, on release (one undo step).
    this.image.style.width = `${drag.width}px`
    this.image.style.height = 'auto'
  }

  private end = (event: PointerEvent): void => {
    const drag = this.drag
    if (!drag || event.pointerId !== drag.pointer) return
    this.stop()
    const pos = this.getPos()
    if (pos === undefined || Math.abs(drag.width - drag.startWidth) < 1) return
    const attrs = {
      ...this.node.attrs,
      width: clampPixels(drag.width),
      height: clampPixels(drag.width * drag.ratio),
    }
    const { tr } = this.view.state
    tr.setNodeMarkup(pos, undefined, attrs)
    tr.setSelection(NodeSelection.create(tr.doc, pos))
    this.view.dispatch(tr)
  }

  private cancel = (): void => this.stop()

  private escape = (event: KeyboardEvent): void => {
    if (event.key !== 'Escape') return
    event.preventDefault()
    event.stopPropagation()
    this.stop()
  }

  private stop(): void {
    if (this.drag) this.handle.releasePointerCapture?.(this.drag.pointer)
    this.drag = null
    this.handle.removeEventListener('pointermove', this.move)
    this.handle.removeEventListener('pointerup', this.end)
    this.handle.removeEventListener('pointercancel', this.cancel)
    this.view.dom.ownerDocument.removeEventListener('keydown', this.escape, true)
    this.dom.removeAttribute('data-resizing')
    this.image.style.removeProperty('width')
    this.image.style.removeProperty('height')
  }

  update(node: PMNode): boolean {
    if (node.type !== this.node.type) return false
    this.node = node
    this.render()
    return true
  }

  stopEvent(event: Event): boolean {
    // The handle's pointer events are a resize, not a drag of the image node.
    return event.target === this.handle
  }

  ignoreMutation(): boolean {
    return true
  }

  destroy(): void {
    this.stop()
    this.handle.removeEventListener('pointerdown', this.start)
  }
}

/**
 * Resize images by dragging a handle at the corner of the selected image
 * (`.writeon-image-handle` inside `.writeon-image`; style it, or use the kit's
 * CSS). The width follows the pointer with the proportions kept, up to the
 * image's natural width and the editor's width; the document changes once,
 * on release, so one undo step reverts it. Escape cancels a drag. Keyboard
 * users need another way: offer `resizeImage()` in a menu. Requires `advancedSchema()`.
 *
 * @example
 * ```ts
 * createEditor({ extensions: [...basic(), advancedSchema(), imageResize()], label })
 * ```
 */
export const imageResize: (options?: ImageResizeOptions) => Extension =
  /* @__PURE__ */ defineExtension((options: ImageResizeOptions = {}) => {
    const minWidth = Math.max(1, options.minWidth ?? 32)
    return {
      name: 'imageResize',
      requires: ['advancedSchema'],
      plugins: () => [
        new Plugin({
          props: {
            nodeViews: {
              image: (node, view, getPos) => new ImageView(node, view, getPos, minWidth),
            },
          },
        }),
      ],
    }
  })
