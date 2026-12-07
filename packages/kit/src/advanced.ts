/**
 * Ready-made UI for the advanced features: image dialog and uploads, table
 * menu, slash commands, mentions and the selection bubble (`mountAdvanced`).
 * Loaded on demand.
 *
 * @packageDocumentation
 * @module @writeon/kit/advanced
 */

import {
  activeImageScale,
  addColumnAfter,
  addColumnBefore,
  addRowAfter,
  addRowBefore,
  advanced,
  deleteColumn,
  deleteRow,
  deleteTable,
  type ImageUploadError,
  imageResize,
  imageUpload,
  insertMention,
  insertTable,
  mergeCells,
  resizeImage,
  splitCell,
  toggleCodeBlock,
  toggleHeaderRow,
  toggleTaskList,
  type UploadFn,
  uploadImages,
} from '@writeon/advanced'
import {
  activeFontFamily,
  activeHighlight,
  activeTextAlign,
  activeTextColor,
  type ColorOption,
  canAlignText,
  fontFamilies,
  highlightColors,
  setFontFamily,
  setHighlight,
  setTextAlign,
  setTextColor,
  type TextAlignment,
  textColors,
} from '@writeon/advanced/formatting'
import type { Command, Editor } from '@writeon/core'
import {
  setHeading,
  toggleBlockquote,
  toggleBulletList,
  toggleOrderedList,
} from '@writeon/core/commands'
import {
  applyProps,
  ariaShortcut,
  basicToolbarItems,
  createBubbleMenu,
  createImageDialog,
  createMenu,
  createSuggestionMenu,
  createToolbar,
  displayShortcut,
  type ElementProps,
  filterSuggestions,
  formatMessage,
  type MenuItem,
  type Messages,
  mergeElementProps,
  resolveMessages,
  type SuggestionItem,
  type SuggestionMenu,
  type ToolbarItem,
} from '@writeon/ui'
import { el, hasIcon, icon, menuList, menuView } from './dom'
import { follow } from './float'
import type { IconName } from './icons'
import { extendToolbars, type ToolbarSlot } from './registry'
import type { KitVideo } from './video-ui'

/** A person offered in the `@` mention list. */
export interface KitMention {
  /** Stored in the document (user id, handle). */
  id: string
  /** Shown after `@`. */
  label: string
  /** Extra line in the list, e.g. a job title. */
  description?: string
}

/** Options for `mountAdvanced()`. */
export interface KitAdvancedOptions {
  /** UI texts, e.g. `uz` from `@writeon/ui/locales/uz`. Default English. */
  messages?: Partial<Messages>
  /**
   * Your image upload (see `fetchUploader()` / `presignedUploader()` in
   * `@writeon/advanced`). Turns on drop, paste and "Upload from device".
   * Without it, images are added by address only.
   */
  upload?: UploadFn
  /** Accepted image types for uploads. Default PNG, JPEG, GIF, WebP (never SVG). */
  accept?: readonly string[]
  /** Largest upload in bytes. Default 10 MB. */
  maxSize?: number
  /** Called for every refused or failed upload, after the kit has announced it. */
  onUploadError?: (error: ImageUploadError) => void
  /**
   * The `/` command menu. `true` (default) offers headings, lists, quote,
   * code block, table and image; pass a function to change that list.
   */
  slash?: boolean | ((defaults: readonly SuggestionItem[]) => readonly SuggestionItem[])
  /** People for `@` mentions, for what was typed after `@`. May be async. Off when left out. */
  mentions?: (query: string) => readonly KitMention[] | Promise<readonly KitMention[]>
  /** The formatting bubble next to selected text. Default: on, except on touch screens. */
  bubble?: boolean
  /** Add image, table, task list and code block buttons to the kit toolbar. Default true. */
  toolbar?: boolean
  /**
   * Add font, text colour, highlight and alignment menus to the kit toolbar,
   * each when its extension (`fontFamily()`, `textColor()`, `highlight()`,
   * `textAlign()`) is in the editor. Default true.
   */
  formatting?: boolean
  /**
   * A handle to resize the selected image by dragging (`imageResize()`).
   * The toolbar's image menu offers sizes either way. Default true.
   */
  imageResize?: boolean
  /**
   * A toolbar next to the selected image: edit (address and alternative
   * text), sizes and delete. Also on touch screens. Default true.
   */
  imageToolbar?: boolean
  /**
   * With `video()` from `@writeon/advanced/video` in the editor: a Video
   * button, a `/` command, a dialog to add or edit a video from a link, and a
   * toolbar next to the selected video. Loaded only when the editor has
   * videos. Default true.
   */
  video?: boolean
  /** Prefix for element ids, needed when several editors share a page. Default: generated. */
  idPrefix?: string
}

/** The mounted advanced UI, returned by `mountAdvanced()`. */
export interface KitAdvanced {
  /** Resolves once the advanced behaviour is turned on in the editor. */
  readonly ready: Promise<void>
  /** Remove the advanced UI. The editor keeps its advanced behaviour. */
  destroy(): void
}

const DEFAULT_ACCEPT = ['image/png', 'image/jpeg', 'image/gif', 'image/webp']
const TABLE_ACTIONS = {
  addRowBefore,
  addRowAfter,
  addColumnBefore,
  addColumnAfter,
  toggleHeaderRow,
  mergeCells,
  splitCell,
  deleteRow,
  deleteColumn,
  deleteTable,
} as const

let counter = 0

/** A command that runs a UI action (opening a dialog or file picker) instead of changing the document. */
const action =
  (fn: () => void): Command =>
  (_state, dispatch) => {
    if (dispatch) fn()
    return true
  }

const prevent = (event: { preventDefault(): void }): void => event.preventDefault()

/**
 * Mount the default kit's advanced UI: image dialog and uploads, table
 * actions, task list and code block buttons in the kit toolbar, the `/`
 * command menu, `@` mentions and the selection bubble. Also turns on the
 * advanced behaviour (`editor.extend()`), keeping the document and undo
 * history. The editor must have `advancedSchema()`. Load this module on
 * demand, so none of it is in your main bundle.
 *
 * @example
 * ```ts
 * const { mountAdvanced } = await import('@writeon/kit/advanced')
 * mountAdvanced(document.querySelector('.writeon-root'), editor, {
 *   messages: uz,
 *   upload: fetchUploader({ url: '/api/upload' }),
 *   mentions: (query) => searchPeople(query),
 * })
 * ```
 */
export function mountAdvanced(
  target: HTMLElement,
  editor: Editor,
  options: KitAdvancedOptions = {},
): KitAdvanced {
  if (!editor.pm.schema.nodes.taskItem) {
    throw new Error(
      '[writeon] mountAdvanced() / <Advanced> needs advancedSchema() in the editor: ' +
        "import { advancedSchema } from '@writeon/advanced/schema' and use " +
        'createEditor({ extensions: [...basic(), advancedSchema()] }) (or useEditor()).',
    )
  }
  const doc = target.ownerDocument
  const m = resolveMessages(options.messages)
  const prefix = options.idPrefix ?? `writeon-kit-adv-${++counter}`
  const { upload } = options
  const offs: (() => void)[] = []
  const added: HTMLElement[] = []
  const add = <T extends HTMLElement>(element: T): T => {
    target.append(element)
    added.push(element)
    return element
  }

  // --- upload errors, announced ---------------------------------------------
  const alert = add(el(doc, 'div', 'writeon-alert'))
  alert.setAttribute('role', 'alert')
  alert.hidden = true
  let alertTimer: ReturnType<typeof setTimeout> | undefined
  const onError = (error: ImageUploadError): void => {
    const message =
      error.code === 'type' ? m.uploadType : error.code === 'size' ? m.uploadSize : m.uploadFailed
    alert.textContent = formatMessage(message, { name: error.file.name })
    alert.hidden = false
    clearTimeout(alertTimer)
    alertTimer = setTimeout(() => {
      alert.hidden = true
    }, 6000)
    options.onUploadError?.(error)
  }
  offs.push(() => clearTimeout(alertTimer))

  // --- video: its dialog and toolbar load on demand, only with video() ---------
  const hasVideo = options.video !== false && editor.pm.schema.nodes.video !== undefined
  let video: KitVideo | null = null
  let destroyed = false
  const onVideo = new Set<() => void>()
  const videoLoaded = hasVideo
    ? import('./video-ui').then(({ mountVideo }) => {
        if (destroyed) return
        video = mountVideo(target, editor, { messages: m, prefix })
        for (const fn of onVideo) fn()
        onVideo.clear()
      })
    : Promise.resolve()
  const openVideo = (): void => {
    if (video) video.dialog.openDialog()
    else onVideo.add(() => video?.dialog.openDialog())
  }

  const extended = editor
    .extend([
      ...advanced(),
      ...(options.imageResize !== false ? [imageResize()] : []),
      ...(upload
        ? [
            imageUpload({
              upload,
              onError,
              label: m.imageUploading,
              ...(options.accept ? { accept: options.accept } : {}),
              ...(options.maxSize ? { maxSize: options.maxSize } : {}),
            }),
          ]
        : []),
    ])
    .catch((error: unknown) => {
      console.error(error)
    })
  const ready = Promise.all([extended, videoLoaded]).then(
    () => {},
    (error: unknown) => {
      console.error(error)
    },
  )

  const pickFiles = (): void => {
    const input = el(doc, 'input')
    input.type = 'file'
    input.accept = (options.accept ?? DEFAULT_ACCEPT).join(',')
    input.multiple = true
    input.addEventListener('change', () => uploadImages(editor, input.files))
    input.click()
  }

  // --- image dialog ---------------------------------------------------------
  const dialog = createImageDialog(editor, { messages: m, idPrefix: `${prefix}-image` })
  {
    const backdrop = add(el(doc, 'div', 'writeon-backdrop'))
    const title = el(doc, 'h2', 'writeon-dialog-title')
    const src = el(doc, 'input', 'writeon-input')
    const alt = el(doc, 'input', 'writeon-input')
    const hint = el(doc, 'p', 'writeon-hint', [m.imageAltHint])
    const decorative = el(doc, 'input')
    const error = el(doc, 'p', 'writeon-error')
    const cancel = el(doc, 'button', 'writeon-secondary', [m.cancel])
    const submit = el(doc, 'button', 'writeon-primary')
    submit.type = 'submit'
    const form = el(doc, 'form', 'writeon-dialog-form', [
      el(doc, 'label', 'writeon-field', [el(doc, 'span', '', [m.imageUrl]), src]),
      el(doc, 'label', 'writeon-field', [el(doc, 'span', '', [m.imageAlt]), alt]),
      hint,
      el(doc, 'label', 'writeon-check', [decorative, el(doc, 'span', '', [m.imageDecorative])]),
      error,
      el(doc, 'div', 'writeon-dialog-actions', [cancel, submit]),
    ])
    const panel = add(el(doc, 'div', 'writeon-dialog', [title, form]))
    const render = (): void => {
      const state = dialog.getState()
      backdrop.hidden = panel.hidden = !state.open
      title.textContent = state.mode === 'edit' ? m.imageEdit : m.image
      submit.textContent = state.mode === 'edit' ? m.imageSave : m.imageInsert
      error.textContent = state.error ?? ''
      applyProps(backdrop, dialog.getBackdropProps())
      applyProps(panel, dialog.getDialogProps())
      applyProps(title, dialog.getTitleProps())
      applyProps(form, dialog.getFormProps())
      applyProps(src, dialog.getSrcInputProps())
      applyProps(alt, dialog.getAltInputProps())
      applyProps(hint, dialog.getAltHintProps())
      applyProps(decorative, dialog.getDecorativeProps())
      applyProps(error, dialog.getErrorProps())
      applyProps(cancel, dialog.getCancelProps())
    }
    offs.push(dialog.subscribe(render))
    render()
  }

  // --- suggestion lists (slash commands, mentions) --------------------------
  const suggestionList = (menu: SuggestionMenu, icons: boolean): void => {
    const list = add(el(doc, 'div', 'writeon-popup writeon-suggest'))
    const status = add(el(doc, 'div', 'writeon-sr-only'))
    let shown: readonly SuggestionItem[] | null = null
    let options: [string, HTMLElement][] = []
    let stop: (() => void) | undefined
    const render = (): void => {
      const state = menu.getState()
      list.hidden = !state.open
      applyProps(list, menu.getListboxProps())
      applyProps(status, menu.getStatusProps())
      status.textContent = state.status
      if (state.items !== shown) {
        shown = state.items
        options = state.items.map((item) => {
          const text = el(doc, 'span', 'writeon-suggest-text', [item.label])
          if (item.description)
            text.append(el(doc, 'span', 'writeon-suggest-description', [item.description]))
          const option = el(doc, 'div', 'writeon-suggest-item', [text])
          if (icons && hasIcon(item.id)) option.prepend(icon(doc, item.id))
          return [item.id, option]
        })
        list.replaceChildren(...options.map(([, option]) => option))
      }
      for (const [id, option] of options) {
        applyProps(option, menu.getOptionProps(id))
        if (id === state.activeId) option.scrollIntoView?.({ block: 'nearest' })
      }
      if (state.open && !stop) stop = follow(menu.reference, list, 'bottom-start')
      else if (!state.open && stop) {
        stop()
        stop = undefined
      }
    }
    offs.push(menu.subscribe(render), () => stop?.())
    render()
  }

  const imageItems = (): SuggestionItem[] => [
    ...(upload
      ? [
          {
            id: 'upload',
            label: m.imageUpload,
            keywords: ['image', 'upload', 'picture'],
            command: () => action(pickFiles),
          },
        ]
      : []),
    {
      id: 'image',
      label: upload ? m.imageFromUrl : m.image,
      keywords: ['image', 'img', 'picture', 'url'],
      command: () => action(() => dialog.openDialog()),
    },
  ]

  if (options.slash !== false) {
    const defaults: SuggestionItem[] = [
      ...([1, 2, 3] as const).map((level) => ({
        id: `heading${level}`,
        label: formatMessage(m.heading, { level }),
        keywords: [`h${level}`, 'heading', 'title'],
        command: () => setHeading(level),
      })),
      {
        id: 'bulletList',
        label: m.bulletList,
        keywords: ['ul', 'list'],
        command: toggleBulletList,
      },
      {
        id: 'orderedList',
        label: m.orderedList,
        keywords: ['ol', 'list', 'number'],
        command: toggleOrderedList,
      },
      { id: 'taskList', label: m.taskList, keywords: ['todo', 'task'], command: toggleTaskList },
      { id: 'blockquote', label: m.blockquote, keywords: ['quote'], command: toggleBlockquote },
      {
        id: 'codeBlock',
        label: m.codeBlock,
        keywords: ['code', 'pre'],
        command: () => toggleCodeBlock(),
      },
      { id: 'table', label: m.insertTable, keywords: ['table'], command: () => insertTable() },
      ...imageItems(),
      ...(hasVideo
        ? [
            {
              id: 'video',
              label: m.video,
              keywords: ['video', 'youtube', 'vimeo', 'embed'],
              command: () => action(openVideo),
            },
          ]
        : []),
    ]
    const all = typeof options.slash === 'function' ? options.slash(defaults) : defaults
    suggestionList(
      createSuggestionMenu(editor, {
        char: '/',
        label: m.commands,
        messages: m,
        idPrefix: `${prefix}-slash`,
        // Only what can run here (no table inside a table, nothing in a code block).
        items: (query) =>
          filterSuggestions(all, query).filter((item) => editor.can(item.command())),
      }),
      true,
    )
  }

  const { mentions } = options
  if (mentions && editor.pm.schema.nodes.mention) {
    const toItems = (people: readonly KitMention[]): SuggestionItem[] =>
      people.map((person) => ({
        id: person.id,
        label: person.label,
        ...(person.description ? { description: person.description } : {}),
        command: () => insertMention({ id: person.id, label: person.label }),
      }))
    suggestionList(
      createSuggestionMenu(editor, {
        char: '@',
        label: m.mentions,
        messages: m,
        idPrefix: `${prefix}-mention`,
        items: (query) => {
          const people = mentions(query)
          return 'then' in people ? people.then(toItems) : toItems(people)
        },
      }),
      false,
    )
  }

  // --- bubble ---------------------------------------------------------------
  const touch = doc.defaultView?.matchMedia?.('(pointer: coarse)').matches === true
  if (options.bubble ?? !touch) {
    const bubble = createBubbleMenu(editor, { idPrefix: `${prefix}-bubble` })
    const items = basicToolbarItems({ messages: m }).filter((item) => item.group === 'marks')
    const bar = createToolbar(editor, { items, messages: m, label: m.selectionToolbar })
    const row = el(doc, 'div', 'writeon-toolbar')
    const buttons = items.map((item) => {
      const button = el(doc, 'button', 'writeon-button')
      if (hasIcon(item.id)) button.append(icon(doc, item.id))
      row.append(button)
      return [item.id, button] as const
    })
    const box = add(el(doc, 'div', 'writeon-popup writeon-bubble', [row]))
    let stop: (() => void) | undefined
    const render = (): void => {
      const { open } = bubble.getState()
      box.hidden = !open
      applyProps(box, bubble.getBubbleProps())
      applyProps(row, bar.getRootProps())
      for (const [id, button] of buttons) applyProps(button, bar.getItemProps(id))
      if (open && !stop) stop = follow(bubble.reference, box, 'top')
      else if (!open && stop) {
        stop()
        stop = undefined
      }
    }
    offs.push(bubble.subscribe(render), bar.subscribe(render), () => stop?.())
    render()
  }
  // --- image toolbar: next to the selected image ------------------------------
  if (options.imageToolbar !== false && editor.pm.schema.nodes.image) {
    // Also on touch screens: an image has no native menu to compete with.
    const imageBubble = createBubbleMenu(editor, { node: 'image', idPrefix: `${prefix}-image-bar` })
    const deleteImage: Command = (state, dispatch) => {
      if ((state.selection as { node?: { type: { name: string } } }).node?.type.name !== 'image')
        return false
      if (dispatch) {
        dispatch(state.tr.deleteSelection().scrollIntoView())
        // The toolbar goes away with the image: keep the keyboard in the editor.
        editor.focus()
      }
      return true
    }
    const size = (scale: number, label: string): ToolbarItem => ({
      id: `image-size-${scale * 100}`,
      label,
      group: 'size',
      command: () => resizeImage(scale),
      isActive: (e) => activeImageScale(e) === scale,
    })
    const items: ToolbarItem[] = [
      {
        id: 'pencil',
        label: `${m.imageEdit}…`,
        group: 'edit',
        command: () => action(() => dialog.openDialog()),
      },
      size(1, m.imageOriginalSize),
      ...[0.75, 0.5, 0.25].map((scale) =>
        size(scale, formatMessage(m.imageScale, { percent: scale * 100 })),
      ),
      { id: 'trash', label: m.imageDelete, group: 'delete', command: () => deleteImage },
    ]
    const bar = createToolbar(editor, { items, messages: m, label: m.imageOptions })
    const row = el(doc, 'div', 'writeon-toolbar')
    let group: string | undefined
    const buttons = items.map((item) => {
      if (group !== undefined && item.group !== group) {
        const separator = el(doc, 'span', 'writeon-separator')
        separator.setAttribute('aria-hidden', 'true')
        row.append(separator)
      }
      group = item.group
      // Sizes are words ("Original size", "50%"); edit and delete are icons named by aria-label.
      const button = el(doc, 'button', 'writeon-button', [
        hasIcon(item.id) ? icon(doc, item.id) : item.label,
      ])
      row.append(button)
      return [item.id, button] as const
    })
    const box = add(el(doc, 'div', 'writeon-popup writeon-bubble writeon-image-bar', [row]))
    let stop: (() => void) | undefined
    const render = (): void => {
      const { open } = imageBubble.getState()
      box.hidden = !open
      applyProps(box, imageBubble.getBubbleProps())
      applyProps(row, bar.getRootProps())
      for (const [id, button] of buttons) applyProps(button, bar.getItemProps(id))
      // Placed again on every change: a resize moves the image's top edge.
      stop?.()
      stop = open ? follow(imageBubble.reference, box, 'top') : undefined
    }
    offs.push(imageBubble.subscribe(render), bar.subscribe(render), () => stop?.())
    render()
  }

  // --- toolbar buttons ------------------------------------------------------
  if (options.toolbar !== false) {
    offs.push(
      extendToolbars(editor, (host) => {
        const slots: ToolbarSlot[] = []
        const renders: (() => void)[] = []
        const subs: (() => void)[] = [editor.subscribe(host.render), dialog.subscribe(host.render)]
        const item = (id: string, tip: string, element: HTMLElement): void => {
          slots.push({
            id,
            tip,
            wrap: element.classList.contains('writeon-item')
              ? element
              : el(host.doc, 'span', 'writeon-item', [element]),
          })
        }
        const withToolbar = (id: string, props: ElementProps): ElementProps =>
          mergeElementProps(
            host.toolbar.getCustomItemProps(id, props),
            host.tooltip.getTriggerProps(id),
          )
        const menu = (
          id: IconName,
          label: string,
          items: MenuItem[],
          decorate?: (item: MenuItem) => Node | null,
        ) => {
          const controller = createMenu(editor, {
            items,
            label,
            idPrefix: `${host.prefix}-${id}`,
          })
          subs.push(controller.subscribe(host.render))
          const view = menuView(host.doc, controller, '', [icon(host.doc, id)], decorate)
          item(id, label, view.wrap)
          return { controller, view }
        }

        // --- formatting: font, colour, alignment (each when its extension is there)
        if (options.formatting !== false) {
          const fonts = fontFamilies(editor)
          if (fonts.length > 0) {
            const font = menu('fontFamily', m.fontFamily, [
              {
                id: 'font-default',
                label: m.defaultFont,
                command: () => setFontFamily(null),
                isActive: (e) => activeFontFamily(e) === null,
              },
              ...fonts.map(
                (f): MenuItem => ({
                  id: `font-${f.id}`,
                  label: f.label,
                  command: () => setFontFamily(f.id),
                  isActive: (e) => activeFontFamily(e) === f.id,
                }),
              ),
            ])
            renders.push(() =>
              font.view.render(withToolbar('fontFamily', font.controller.getTriggerProps())),
            )
          }

          // A colour menu: "default" first, then each colour with its swatch. The
          // button shows the colour at the selection through --writeon-swatch.
          const colorMenu = (
            id: 'textColor' | 'highlight',
            label: string,
            none: string,
            colors: readonly ColorOption[],
            set: (color: string | null) => Command,
            active: (e: Editor) => string | null,
          ): void => {
            if (colors.length === 0) return
            // Item ids as in 1.0 for the text colour: color-default, color-<id>.
            const prefix = id === 'textColor' ? 'color' : id
            const swatchOf = new Map(colors.map((c) => [`${prefix}-${c.id}`, c.value]))
            const swatch = (value: string | undefined): HTMLElement => {
              const span = el(host.doc, 'span', 'writeon-swatch')
              span.setAttribute('aria-hidden', 'true')
              // CSSOM, not a style attribute: allowed under a strict CSP.
              if (value) span.style.setProperty('--writeon-swatch', value)
              else span.setAttribute('data-empty', '')
              return span
            }
            const color = menu(
              id,
              label,
              [
                {
                  id: `${prefix}-default`,
                  label: none,
                  command: () => set(null),
                  isActive: (e) => active(e) === null,
                },
                ...colors.map(
                  (c): MenuItem => ({
                    id: `${prefix}-${c.id}`,
                    label: c.label,
                    command: () => set(c.id),
                    isActive: (e) => active(e) === c.id,
                  }),
                ),
              ],
              (entry) => swatch(swatchOf.get(entry.id)),
            )
            color.view.trigger.classList.add(
              id === 'textColor' ? 'writeon-color-trigger' : 'writeon-highlight-trigger',
            )
            renders.push(() => {
              const current = active(editor)
              const value = colors.find((c) => c.id === current)?.value
              if (value) color.view.trigger.style.setProperty('--writeon-swatch', value)
              else color.view.trigger.style.removeProperty('--writeon-swatch')
              color.view.render(withToolbar(id, color.controller.getTriggerProps()))
            })
          }
          colorMenu(
            'textColor',
            m.textColor,
            m.defaultColor,
            textColors(editor),
            setTextColor,
            activeTextColor,
          )
          colorMenu(
            'highlight',
            m.highlight,
            m.defaultHighlight,
            highlightColors(editor),
            setHighlight,
            activeHighlight,
          )

          if (canAlignText(editor)) {
            const ALIGN: Record<TextAlignment, { icon: IconName; label: string }> = {
              left: { icon: 'alignLeft', label: m.alignLeft },
              center: { icon: 'alignCenter', label: m.alignCenter },
              right: { icon: 'alignRight', label: m.alignRight },
              justify: { icon: 'alignJustify', label: m.alignJustify },
            }
            const align = menu(
              'alignLeft',
              m.textAlign,
              (Object.keys(ALIGN) as TextAlignment[]).map(
                (value): MenuItem => ({
                  id: `align-${value}`,
                  label: ALIGN[value].label,
                  command: () => setTextAlign(value),
                  isActive: (e) => (activeTextAlign(e) ?? 'left') === value,
                }),
              ),
            )
            let shown: IconName = 'alignLeft'
            renders.push(() => {
              // The button shows the alignment at the selection.
              const current = ALIGN[activeTextAlign(editor) ?? 'left'].icon
              if (current !== shown) {
                shown = current
                align.view.trigger.querySelector('svg')?.replaceWith(icon(host.doc, current))
              }
              align.view.render(withToolbar('alignLeft', align.controller.getTriggerProps()))
            })
          }
        }

        if (editor.pm.schema.nodes.image) {
          // Without an image selected the button adds one (a menu with upload, or the dialog);
          // with one selected it opens the image menu: edit, and sizes for keyboard users.
          const add = upload
            ? menu('image', m.image, [
                { id: 'upload', label: m.imageUpload, command: () => action(pickFiles) },
                {
                  id: 'image',
                  label: m.imageFromUrl,
                  command: () => action(() => dialog.openDialog()),
                },
              ])
            : null
          const trigger =
            add?.view.trigger ?? el(host.doc, 'button', 'writeon-button', [icon(host.doc, 'image')])
          if (!add) item('image', m.image, el(host.doc, 'span', 'writeon-item', [trigger]))
          const size = (scale: number, label: string): MenuItem => ({
            id: `image-size-${scale * 100}`,
            label,
            command: () => resizeImage(scale),
            isActive: (e) => activeImageScale(e) === scale,
          })
          const options = createMenu(editor, {
            label: m.imageOptions,
            idPrefix: `${host.prefix}-image-options`,
            items: [
              {
                id: 'image-edit',
                label: `${m.imageEdit}…`,
                command: () => action(() => dialog.openDialog()),
              },
              size(1, m.imageOriginalSize),
              ...[0.75, 0.5, 0.25].map((scale) =>
                size(scale, formatMessage(m.imageScale, { percent: scale * 100 })),
              ),
            ],
          })
          subs.push(options.subscribe(host.render))
          const optionsList = menuList(host.doc, options)
          trigger.parentElement?.classList.add('writeon-menu-wrap')
          trigger.parentElement?.append(optionsList.list)
          renders.push(() => {
            const props = dialog.getState().imageSelected
              ? options.getTriggerProps()
              : add
                ? mergeElementProps(add.controller.getTriggerProps(), {
                    attrs: { 'aria-label': m.image },
                    on: {},
                  })
                : mergeElementProps(
                    // Left over from the image menu.
                    {
                      attrs: {
                        id: undefined,
                        'aria-controls': undefined,
                        'aria-expanded': undefined,
                        'data-state': undefined,
                      },
                      on: {},
                    },
                    dialog.getTriggerProps(),
                  )
            if (add) add.view.render(withToolbar('image', props))
            else applyProps(trigger, withToolbar('image', props))
            optionsList.render()
          })
        }

        if (hasVideo) {
          // The dialog is in the video chunk: the button waits for it, then follows its state.
          const button = el(host.doc, 'button', 'writeon-button', [icon(host.doc, 'video')])
          item('video', m.video, button)
          const attach = (): void => {
            if (!video) return
            subs.push(video.dialog.subscribe(host.render))
            host.render()
          }
          if (video) attach()
          else {
            onVideo.add(attach)
            // This toolbar may go before the chunk arrives.
            subs.push(() => onVideo.delete(attach))
          }
          renders.push(() =>
            applyProps(
              button,
              withToolbar(
                'video',
                video
                  ? video.dialog.getTriggerProps()
                  : { attrs: { type: 'button', 'aria-label': m.video, disabled: true }, on: {} },
              ),
            ),
          )
        }

        const tableItems = (Object.keys(TABLE_ACTIONS) as (keyof typeof TABLE_ACTIONS)[]).map(
          (id): MenuItem => ({ id, label: m[id], command: TABLE_ACTIONS[id] }),
        )
        const table = menu('table', m.table, tableItems)
        // Outside a table the button inserts one; inside, it opens the table actions.
        renders.push(() => {
          const inTable = editor.can(addRowAfter())
          table.view.render(
            withToolbar(
              'table',
              inTable
                ? mergeElementProps(table.controller.getTriggerProps(), {
                    attrs: { disabled: false },
                    on: {},
                  })
                : {
                    attrs: {
                      type: 'button',
                      'aria-label': m.insertTable,
                      'aria-haspopup': undefined,
                      'aria-expanded': undefined,
                      'aria-controls': undefined,
                      'data-state': undefined,
                      disabled: !editor.can(insertTable()),
                    },
                    on: { mousedown: prevent, click: () => editor.run(insertTable()) },
                  },
            ),
          )
        })

        const toggle = (
          id: 'taskList' | 'codeBlock',
          label: string,
          shortcut: string,
          command: () => Command,
        ): void => {
          const button = el(host.doc, 'button', 'writeon-button', [icon(host.doc, id)])
          item(id, `${label}  ${displayShortcut(shortcut)}`, button)
          renders.push(() => {
            const active = editor.isActive(id)
            applyProps(
              button,
              withToolbar(id, {
                attrs: {
                  type: 'button',
                  'aria-label': label,
                  'aria-keyshortcuts': ariaShortcut(shortcut),
                  'aria-pressed': String(active),
                  'data-state': active ? 'on' : 'off',
                  disabled: !editor.can(command()),
                },
                on: { mousedown: prevent, click: () => editor.run(command()) },
              }),
            )
          })
        }
        toggle('taskList', m.taskList, 'Mod-Shift-9', toggleTaskList)
        toggle('codeBlock', m.codeBlock, 'Mod-Alt-c', () => toggleCodeBlock())

        const remove = host.addGroup(slots, () => {
          for (const render of renders) render()
        })
        return () => {
          for (const off of subs) off()
          remove()
        }
      }),
    )
  }

  return {
    ready,
    destroy() {
      destroyed = true
      onVideo.clear()
      video?.destroy()
      for (const off of offs) off()
      for (const element of added) element.remove()
    },
  }
}
