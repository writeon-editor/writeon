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

/** Where a handle sits, and which way dragging it makes the image wider (x) or taller (y). */
const HANDLES = {
  nw: { x: -1, y: -1 },
  ne: { x: 1, y: -1 },
  sw: { x: -1, y: 1 },
  se: { x: 1, y: 1 },
  w: { x: -1, y: 0 },
  e: { x: 1, y: 0 },
} as const
type HandleName = keyof typeof HANDLES

/** Parts of the natural width a drag snaps to (within SNAP pixels), unless Alt is held. */
const SNAP_SCALES = [1, 0.75, 0.5, 0.25]
const SNAP = 8

interface Drag {
  handle: HTMLElement
  pointer: number
  startX: number
  startY: number
  startWidth: number
  natural: { width: number; height: number }
  min: number
  max: number
  x: number
  y: number
  width: number
}

/**
 * The editor's view of an image: the `<img>`, resize handles at the corners
 * and sides, and a size label shown during a drag.
 */
class ImageView implements NodeView {
  dom: HTMLElement
  private image: HTMLImageElement
  private label: HTMLElement
  private handles: HTMLElement[]
  private drag: Drag | null = null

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
    // Draggable all the time, like a bare <img>. ProseMirror otherwise makes it
    // draggable only during a press on the selected image, and removing that on
    // release lets the browser move the caret out: the image would be deselected.
    this.dom.draggable = true
    this.image = doc.createElement('img')
    this.label = doc.createElement('span')
    this.label.className = 'writeon-image-size'
    this.label.setAttribute('aria-hidden', 'true')
    this.handles = (Object.keys(HANDLES) as HandleName[]).map((name) => {
      const handle = doc.createElement('span')
      handle.className = 'writeon-image-handle'
      handle.setAttribute('data-handle', name)
      // Pointer only: keyboard users size images with resizeImage() (the kit's Image menu).
      handle.setAttribute('aria-hidden', 'true')
      handle.addEventListener('pointerdown', this.start)
      handle.addEventListener('dblclick', this.original)
      // The image node is draggable; a handle is not a place to start dragging it.
      handle.addEventListener('dragstart', prevent)
      handle.addEventListener('mousedown', prevent)
      return handle
    })
    this.dom.append(this.image, this.label, ...this.handles)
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
    const handle = event.currentTarget as HTMLElement
    const direction = HANDLES[handle.getAttribute('data-handle') as HandleName]
    if (event.button !== 0 || !this.view.editable || !direction) return
    const natural = naturalSize(this.image)
    const box = this.image.getBoundingClientRect()
    if (!natural || box.width === 0) return
    event.preventDefault()
    const parent = this.dom.parentElement
    const available = parent ? parent.clientWidth : natural.width
    const max = Math.max(this.minWidth, Math.min(natural.width, available))
    this.drag = {
      handle,
      pointer: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startWidth: box.width,
      natural,
      min: Math.min(this.minWidth, max),
      max,
      x: direction.x,
      y: direction.y,
      width: box.width,
    }
    handle.setPointerCapture?.(event.pointerId)
    handle.addEventListener('pointermove', this.move)
    handle.addEventListener('pointerup', this.end)
    handle.addEventListener('pointercancel', this.cancel)
    this.view.dom.ownerDocument.addEventListener('keydown', this.escape, true)
    this.dom.setAttribute('data-resizing', handle.getAttribute('data-handle') ?? '')
    this.show(box.width)
  }

  private move = (event: PointerEvent): void => {
    const drag = this.drag
    if (!drag || event.pointerId !== drag.pointer) return
    // Outwards from the handle is wider. A corner follows whichever of the two
    // directions moved further (height converted to width by the proportions).
    const byX = (event.clientX - drag.startX) * drag.x
    const byY = ((event.clientY - drag.startY) * drag.y * drag.natural.width) / drag.natural.height
    const delta = drag.y !== 0 && Math.abs(byY) > Math.abs(byX) ? byY : byX
    let width = Math.max(drag.min, Math.min(drag.max, drag.startWidth + delta))
    if (!event.altKey) {
      const targets = [...SNAP_SCALES.map((scale) => drag.natural.width * scale), drag.max]
      const near = targets.find((target) => Math.abs(target - width) <= SNAP)
      if (near !== undefined && near >= drag.min && near <= drag.max) width = near
    }
    drag.width = Math.round(width)
    // A live preview only; the document changes once, on release (one undo step).
    this.image.style.width = `${drag.width}px`
    this.image.style.height = 'auto'
    this.show(drag.width)
  }

  /** The size label: "320 × 240 · 80%" (of the natural width). */
  private show(width: number): void {
    const natural = this.drag?.natural
    if (!natural) return
    const height = Math.round((width * natural.height) / natural.width)
    const percent = Math.round((width / natural.width) * 100)
    this.label.textContent = `${Math.round(width)} × ${height} · ${percent}%`
  }

  private end = (event: PointerEvent): void => {
    const drag = this.drag
    if (!drag || event.pointerId !== drag.pointer) return
    this.stop()
    if (Math.abs(drag.width - drag.startWidth) < 1) return
    this.apply(drag.width, (drag.width * drag.natural.height) / drag.natural.width)
  }

  /** Double-click on a handle: back to the natural size. */
  private original = (event: MouseEvent): void => {
    event.preventDefault()
    const natural = naturalSize(this.image)
    if (!natural || !this.view.editable) return
    this.apply(natural.width, natural.height)
  }

  private apply(width: number, height: number): void {
    const pos = this.getPos()
    if (pos === undefined) return
    const attrs = { ...this.node.attrs, width: clampPixels(width), height: clampPixels(height) }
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
    const drag = this.drag
    this.drag = null
    if (drag) {
      drag.handle.releasePointerCapture?.(drag.pointer)
      drag.handle.removeEventListener('pointermove', this.move)
      drag.handle.removeEventListener('pointerup', this.end)
      drag.handle.removeEventListener('pointercancel', this.cancel)
    }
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
    // A handle's pointer events are a resize, not a drag of the image node.
    return this.handles.includes(event.target as HTMLElement)
  }

  ignoreMutation(): boolean {
    return true
  }

  destroy(): void {
    this.stop()
  }
}

const prevent = (event: Event): void => event.preventDefault()

function keepImageSelected(
  view: EditorView,
  _pos: number,
  node: PMNode,
  nodePos: number,
  _event: MouseEvent,
  direct: boolean,
): boolean {
  if (!direct || node.type.name !== 'image') return false
  view.dispatch(view.state.tr.setSelection(NodeSelection.create(view.state.doc, nodePos)))
  return true
}

/**
 * Resize images by dragging handles at the corners and sides of the selected
 * image (`.writeon-image-handle[data-handle="nw|ne|sw|se|w|e"]` inside
 * `.writeon-image`; style them, or use the kit's CSS). The proportions are
 * kept; the width stays between `minWidth` and the smaller of the image's
 * natural width and the editor's width, and snaps to 100/75/50/25% of the
 * natural width (hold Alt to drag freely). `.writeon-image-size` shows the size
 * during a drag ("320 × 240 · 80%"). The document changes once, on release, so
 * one undo step reverts it; Escape cancels; a double-click on a handle returns
 * to the natural size. Keyboard users need another way: offer
 * `resizeImage()` in a menu. Requires `advancedSchema()`.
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
            // A double or triple click on an image keeps it selected (with its
            // handles) instead of selecting the text next to it.
            handleDoubleClickOn: keepImageSelected,
            handleTripleClickOn: keepImageSelected,
          },
        }),
      ],
    }
  })
