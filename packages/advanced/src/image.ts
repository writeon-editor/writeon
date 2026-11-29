import type { Command, Editor } from '@mfsv-rte/core'
import { defineExtension, type Extension } from '@mfsv-rte/core/extension'
import { type EditorState, NodeSelection, Plugin, PluginKey } from 'prosemirror-state'
import { Decoration, DecorationSet, type EditorView } from 'prosemirror-view'

/** Attributes of an image node. */
export interface ImageAttrs {
  /** Image URL. Must pass `isAllowedImageSrc()`. */
  src: string
  /** Text alternative. `""` marks a decorative image; leave it out only if you will ask for it later. */
  alt?: string | null
  /** Optional `title` attribute. */
  title?: string | null
  /** Width in pixels (1–20000), so the page does not jump while loading. */
  width?: number | null
  /** Height in pixels (1–20000). */
  height?: number | null
}

/**
 * Insert an image at the selection. Returns false when the schema refuses
 * the `src` (unsafe protocol, SVG data URL, base64 not enabled). Requires `advancedSchema()`.
 */
export function insertImage(attrs: ImageAttrs): Command {
  return (state, dispatch) => {
    const type = state.schema.nodes.image
    if (!type) return false
    let node: ReturnType<typeof type.create>
    try {
      node = type.create({ alt: null, title: null, width: null, height: null, ...attrs })
      node.check() // runs the schema's attribute validation (e.g. a safe src)
    } catch {
      return false
    }
    dispatch?.(state.tr.replaceSelectionWith(node).scrollIntoView())
    return true
  }
}

/** Change attributes (e.g. `alt`) of the selected image. Requires `advancedSchema()`. */
export function updateImage(attrs: Partial<ImageAttrs>): Command {
  return (state, dispatch) => {
    const { selection } = state
    if (!(selection instanceof NodeSelection) || selection.node.type.name !== 'image') return false
    try {
      const next = { ...selection.node.attrs, ...attrs }
      selection.node.type.create(next).check()
      dispatch?.(state.tr.setNodeMarkup(selection.from, undefined, next))
      return true
    } catch {
      return false
    }
  }
}

// --- upload -----------------------------------------------------------------

/** Passed to your `UploadFn` with each file. */
export interface UploadContext {
  /** Aborted when the editor is destroyed or the upload is cancelled. */
  signal: AbortSignal
  /** Report progress between 0 and 1. */
  onProgress: (fraction: number) => void
}

/** What an upload resolves to: the stored file's URL, optionally with its size. */
export type UploadResult =
  | string
  | {
      /** URL of the stored file. */
      src: string
      /** Width in pixels. Default: measured from the file, if ready in time. */
      width?: number
      /** Height in pixels. Default: measured from the file, if ready in time. */
      height?: number
    }

/** Store a file and return where it can be loaded from. */
export type UploadFn = (file: File, context: UploadContext) => Promise<UploadResult>

/**
 * Why a file was refused or failed: `'type'` not an accepted MIME type,
 * `'size'` too large, `'upload'` the upload rejected, `'src'` the schema
 * refused the returned URL.
 */
export type ImageUploadErrorCode = 'type' | 'size' | 'upload' | 'src'

/** A refused or failed image upload, passed to `ImageUploadOptions.onError`. */
export class ImageUploadError extends Error {
  /** Why the file was refused or failed. */
  readonly code: ImageUploadErrorCode
  /** The file concerned. */
  readonly file: File
  constructor(
    code: ImageUploadErrorCode,
    file: File,
    message: string,
    options?: { cause?: unknown },
  ) {
    super(message)
    this.name = 'ImageUploadError'
    this.code = code
    this.file = file
    if (options?.cause !== undefined) (this as { cause?: unknown }).cause = options.cause
  }
}

/** Options for `imageUpload()`. */
export interface ImageUploadOptions {
  /** Your upload. See `fetchUploader()` and `presignedUploader()` for ready-made ones. */
  upload: UploadFn
  /**
   * Accepted MIME types. Default PNG, JPEG, GIF, WebP. SVG is left out on
   * purpose: an SVG served from your domain can run scripts.
   */
  accept?: readonly string[]
  /** Largest accepted file in bytes. Default 10 MB. */
  maxSize?: number
  /** Called for every refused or failed file. The placeholder is already gone. */
  onError?: (error: ImageUploadError) => void
  /** Accessible name of the progress placeholder. Default "Uploading image". */
  label?: string
}

interface ResolvedUploadOptions {
  upload: UploadFn
  accept: readonly string[]
  maxSize: number
  label: string
  onError: ((error: ImageUploadError) => void) | undefined
}

const DEFAULT_ACCEPT = ['image/png', 'image/jpeg', 'image/gif', 'image/webp']

interface Placeholder {
  id: number
  pos: number
}

type Meta = { add: Placeholder; element: HTMLElement } | { remove: number }

const uploadKey = new PluginKey<DecorationSet>('mfsvImageUpload')

let nextId = 0

function placeholderElement(doc: Document, label: string): HTMLElement {
  const element = doc.createElement('div')
  element.setAttribute('data-rte-upload', '')
  element.setAttribute('role', 'progressbar')
  element.setAttribute('aria-label', label)
  element.setAttribute('aria-valuemin', '0')
  element.setAttribute('aria-valuemax', '100')
  element.setAttribute('aria-valuenow', '0')
  element.style.setProperty('--rte-upload-progress', '0')
  return element
}

function findPlaceholder(state: EditorState, id: number): number | null {
  const set = uploadKey.getState(state)
  const found = set?.find(undefined, undefined, (spec) => spec.uploadId === id)
  return found?.[0]?.from ?? null
}

/** Natural size of an image file, so the page does not jump when it loads. */
function readSize(file: File): Promise<{ width: number; height: number } | null> {
  if (typeof Image === 'undefined' || typeof URL === 'undefined' || !URL.createObjectURL) {
    return Promise.resolve(null)
  }
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file)
    const image = new Image()
    const done = (size: { width: number; height: number } | null): void => {
      URL.revokeObjectURL(url)
      resolve(size)
    }
    image.onload = () =>
      done(
        image.naturalWidth > 0 ? { width: image.naturalWidth, height: image.naturalHeight } : null,
      )
    image.onerror = () => done(null)
    image.src = url
  })
}

function startUploads(
  view: EditorView,
  files: readonly File[],
  pos: number,
  options: ResolvedUploadOptions,
  controllers: Set<AbortController>,
): void {
  for (const file of files) {
    const fail = (code: ImageUploadErrorCode, message: string, cause?: unknown): void => {
      options.onError?.(new ImageUploadError(code, file, message, { cause }))
    }
    if (!options.accept.includes(file.type)) {
      fail(
        'type',
        `[mfsv-rte] "${file.name}" is not an accepted image type (${file.type || 'unknown'}).`,
      )
      continue
    }
    if (file.size > options.maxSize) {
      fail('size', `[mfsv-rte] "${file.name}" is larger than ${options.maxSize} bytes.`)
      continue
    }

    const id = ++nextId
    const element = placeholderElement(view.dom.ownerDocument, options.label)
    view.dispatch(view.state.tr.setMeta(uploadKey, { add: { id, pos }, element } satisfies Meta))
    const controller = new AbortController()
    controllers.add(controller)
    const remove = (): void => {
      controllers.delete(controller)
      if (view.isDestroyed) return
      view.dispatch(view.state.tr.setMeta(uploadKey, { remove: id } satisfies Meta))
    }

    const onProgress = (fraction: number): void => {
      const value = Math.max(0, Math.min(1, fraction))
      element.setAttribute('aria-valuenow', String(Math.round(value * 100)))
      element.style.setProperty('--rte-upload-progress', String(value))
    }

    // Measured alongside the upload; used if ready by then, never waited for.
    let size: { width: number; height: number } | null = null
    void readSize(file).then((measured) => {
      size = measured
    })
    options
      .upload(file, { signal: controller.signal, onProgress })
      .then((result) => {
        if (controller.signal.aborted || view.isDestroyed) return
        const at = findPlaceholder(view.state, id)
        remove()
        if (at === null) return // the placeholder's place was deleted meanwhile
        const value = typeof result === 'string' ? { src: result } : result
        const type = view.state.schema.nodes.image
        if (!type) return
        try {
          const node = type.create({
            src: value.src,
            alt: null,
            title: null,
            width: value.width ?? size?.width ?? null,
            height: value.height ?? size?.height ?? null,
          })
          node.check()
          view.dispatch(view.state.tr.insert(at, node))
        } catch (cause) {
          fail(
            'src',
            `[mfsv-rte] The upload returned a src the schema refuses: ${value.src}`,
            cause,
          )
        }
      })
      .catch((cause: unknown) => {
        const aborted = controller.signal.aborted
        remove()
        if (!aborted) fail('upload', `[mfsv-rte] Uploading "${file.name}" failed.`, cause)
      })
  }
}

const imageFiles = (list: FileList | null | undefined): File[] =>
  Array.from(list ?? []).filter((file) => file.type.startsWith('image/'))

/**
 * Upload images that are pasted, dropped or chosen with a file picker
 * (`uploadImages(editor, files)`), showing an accessible progress
 * placeholder (`[data-rte-upload]`, `role="progressbar"`, CSS variable
 * `--rte-upload-progress`) where each will appear. Requires `advancedSchema()`.
 *
 * @example
 * ```ts
 * imageUpload({
 *   upload: fetchUploader({ url: '/api/upload' }),
 *   onError: (error) => toast(error.message),
 * })
 * ```
 */
export const imageUpload: (options: ImageUploadOptions) => Extension =
  /* @__PURE__ */ defineExtension((options: ImageUploadOptions) => {
    const resolved: ResolvedUploadOptions = {
      upload: options.upload,
      accept: options.accept ?? DEFAULT_ACCEPT,
      maxSize: options.maxSize ?? 10 * 1024 * 1024,
      label: options.label ?? 'Uploading image',
      onError: options.onError,
    }
    return {
      name: 'imageUpload',
      requires: ['advancedSchema'],
      plugins: () => {
        const controllers = new Set<AbortController>()
        return [
          new Plugin<DecorationSet>({
            key: uploadKey,
            state: {
              init: () => DecorationSet.empty,
              apply(tr, set) {
                let next = set.map(tr.mapping, tr.doc)
                const meta = tr.getMeta(uploadKey) as Meta | undefined
                if (meta && 'add' in meta) {
                  const widget = Decoration.widget(meta.add.pos, meta.element, {
                    uploadId: meta.add.id,
                    side: -1,
                  })
                  next = next.add(tr.doc, [widget])
                } else if (meta && 'remove' in meta) {
                  next = next.remove(
                    next.find(undefined, undefined, (spec) => spec.uploadId === meta.remove),
                  )
                }
                return next
              },
            },
            props: {
              decorations: (state) => uploadKey.getState(state),
              handlePaste(view, event) {
                const data = event.clipboardData
                // Pasted web content brings its own <img src>; only bare files are uploaded.
                if (!data || data.getData('text/html')) return false
                const files = imageFiles(data.files)
                if (files.length === 0) return false
                startUploads(view, files, view.state.selection.from, resolved, controllers)
                return true
              },
              handleDrop(view, event) {
                const files = imageFiles(event.dataTransfer?.files)
                if (files.length === 0) return false
                const at = view.posAtCoords({ left: event.clientX, top: event.clientY })
                startUploads(
                  view,
                  files,
                  at?.pos ?? view.state.selection.from,
                  resolved,
                  controllers,
                )
                return true
              },
            },
            view: (view) => {
              uploaders.set(view, (files) =>
                startUploads(view, files, view.state.selection.from, resolved, controllers),
              )
              return {
                destroy: () => {
                  uploaders.delete(view)
                  for (const controller of controllers) controller.abort()
                  controllers.clear()
                },
              }
            },
          }),
        ]
      },
    }
  })

const uploaders = new WeakMap<EditorView, (files: readonly File[]) => void>()

/**
 * Upload files chosen elsewhere (a file input, a button) at the selection,
 * through the editor's `imageUpload()` extension. Returns false when the
 * editor is not mounted or has no `imageUpload()`.
 *
 * @example
 * ```ts
 * input.addEventListener('change', () => uploadImages(editor, input.files))
 * ```
 */
export function uploadImages(editor: Editor, files: FileList | readonly File[] | null): boolean {
  const view = editor.pm.view
  const start = view ? uploaders.get(view) : undefined
  if (!start || !files) return false
  start(Array.from(files))
  return true
}
