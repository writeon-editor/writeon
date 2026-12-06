import type { Command, Editor } from '@writeon/core'
import type { Node as PMNode } from 'prosemirror-model'
import { type Messages, resolveMessages } from './messages'
import { escapeCloses, focusSoon, trapTab } from './modal'
import type { ElementProps, UIEvent } from './props'
import { formatMessage } from './toolbar'

/** Options for `createVideoDialog()`. */
export interface VideoDialogOptions {
  /** Overrides for the labels and error messages; English by default. */
  messages?: Partial<Messages>
  /** Prefix for element ids, needed when several editors share a page. Default: generated. */
  idPrefix?: string
}

/** Snapshot of a video dialog. */
export interface VideoDialogState {
  /** The dialog is open. */
  readonly open: boolean
  /** "insert" adds a new video from a link; "edit" changes the selected video. */
  readonly mode: 'insert' | 'edit'
  /** Current value of the link field. */
  readonly url: string
  /** Current value of the title field. */
  readonly title: string
  /** Validation message, or null. */
  readonly error: string | null
  /** Whether the editor can hold videos (has `video()` from `@writeon/advanced/video`). */
  readonly available: boolean
  /** Whether a video is selected, so the trigger opens in "edit" mode. */
  readonly videoSelected: boolean
  /** Labels of the providers a link can be from (the `insertable` ones), e.g. `['YouTube', 'Vimeo']`. */
  readonly providers: readonly string[]
}

/** Controller returned by `createVideoDialog()`. */
export interface VideoDialog {
  /** The current state; the same object until something changes. */
  getState(): VideoDialogState
  /** Call `listener` on every state change; returns the unsubscribe function. */
  subscribe(listener: () => void): () => void
  /** Open for the selected video (edit) or a new one (insert). */
  openDialog(): void
  /** Close without applying and focus the editor. Does nothing while closed. */
  close(): void
  /** Set the link field; clears an error. */
  setUrl(url: string): void
  /** Set the title field. */
  setTitle(title: string): void
  /** Validate and apply. Returns false and sets `error` when no provider recognises the link. */
  apply(): boolean
  /**
   * Props for the toolbar button: aria-label (add or edit video), aria-haspopup, aria-expanded,
   * data-state; disabled without `video()`. Click opens the dialog; mousedown is prevented to
   * keep the selection.
   */
  getTriggerProps(): ElementProps
  /** The modal panel. Traps Tab inside and closes on Escape. */
  getDialogProps(): ElementProps
  /** An optional full-screen layer behind the panel; a press on it closes the dialog. */
  getBackdropProps(): ElementProps
  /** Props for the dialog's heading (not the video title): the id aria-labelledby points to. */
  getTitleProps(): ElementProps
  /** Props for the form: submit calls `apply()` instead of submitting the page. */
  getFormProps(): ElementProps
  /** Props for the link input: id, value, inputmode="url", aria-describedby (hint, and error when invalid). */
  getUrlInputProps(): ElementProps
  /** Props for the hint under the link input (the accepted sites, `videoUrlHint`). */
  getUrlHintProps(): ElementProps
  /** Props for the video title input: id, value, maxlength, aria-describedby (its hint). */
  getTitleInputProps(): ElementProps
  /** Props for the hint under the title input. */
  getTitleHintProps(): ElementProps
  /** Props for the error message: role="alert", hidden while there is no error. */
  getErrorProps(): ElementProps
  /** Props for the Cancel button, which closes the dialog. */
  getCancelProps(): ElementProps
}

/** What `video()` puts on its node type for this dialog (the dialog does not import it). */
interface VideoCommands {
  parse(url: string): { provider: string; id: string; start: number | null } | null
  address(attrs: VideoAttrs): string | null
  insert(attrs: VideoAttrs): Command
  update(attrs: Partial<VideoAttrs>): Command
}

interface VideoAttrs {
  provider: string
  id: string
  title: string | null
  start: number | null
}

let counter = 0
const MAX_TITLE = 500

function selectedVideo(editor: Editor): VideoAttrs | null {
  // A NodeSelection carries the selected node (checked by shape, so this
  // package does not bundle prosemirror-state).
  const node = (editor.pm.state.selection as { node?: PMNode }).node
  return node?.type.name === 'video' ? (node.attrs as VideoAttrs) : null
}

/**
 * Behaviour and accessibility for adding a video from a link and editing its
 * title (WAI-ARIA modal dialog pattern): focus moves into the dialog and
 * stays there (Tab cycles), Escape or Cancel closes it, focus returns to the
 * editor. The link must be one that the editor's video providers recognise;
 * the document stores the provider and id, never the link. Needs `video()`
 * from `@writeon/advanced/video` in the editor.
 *
 * @example
 * ```ts
 * const dialog = createVideoDialog(editor, { messages: uz })
 * button.addEventListener('click', () => dialog.openDialog())
 * dialog.subscribe(render) // draw the panel from dialog.getState() and the prop getters
 * ```
 */
export function createVideoDialog(editor: Editor, options: VideoDialogOptions = {}): VideoDialog {
  const messages = resolveMessages(options.messages)
  const prefix = options.idPrefix ?? `writeon-video-${++counter}`
  const ids = {
    dialog: `${prefix}-dialog`,
    heading: `${prefix}-heading`,
    url: `${prefix}-url`,
    urlHint: `${prefix}-url-hint`,
    title: `${prefix}-title`,
    titleHint: `${prefix}-title-hint`,
    error: `${prefix}-error`,
  }
  const spec = () => editor.pm.schema.nodes.video?.spec
  const commands = () => spec()?.videoCommands as VideoCommands | undefined
  const providerLabels = (): readonly string[] =>
    ((spec()?.providers ?? []) as { label: string; insertable?: boolean }[])
      .filter((provider) => provider.insertable !== false)
      .map((provider) => provider.label)
  // The same array while the schema is the same, so a snapshot compares equal.
  const labels = providerLabels()
  const list = labels.join(', ')

  let open = false
  let mode: VideoDialogState['mode'] = 'insert'
  let url = ''
  let title = ''
  let error: string | null = null
  // The video being edited, and the link it was shown with: an unchanged link keeps the video
  // as it is, even one whose provider is no longer insertable.
  let editing: VideoAttrs | null = null
  let shownUrl = ''
  let state = snapshot()
  const listeners = new Set<() => void>()
  let detach: (() => void) | null = null

  function snapshot(): VideoDialogState {
    return {
      open,
      mode,
      url,
      title,
      error,
      available: commands() !== undefined,
      videoSelected: selectedVideo(editor) !== null,
      providers: labels,
    }
  }

  const escape = escapeCloses(() => controller.close())
  function emit(): void {
    const next = snapshot()
    if (same(state, next)) return
    state = next
    escape.sync(open)
    for (const listener of [...listeners]) listener()
  }

  function fail(): false {
    error = formatMessage(messages.videoInvalid, { providers: list })
    emit()
    focusSoon(ids.url)
    return false
  }

  const controller: VideoDialog = {
    getState() {
      if (!detach) {
        const next = snapshot()
        if (!same(state, next)) state = next
      }
      return state
    },
    subscribe(listener) {
      listeners.add(listener)
      if (!detach) {
        detach = editor.subscribe(emit)
        emit()
      }
      return () => {
        listeners.delete(listener)
        if (listeners.size === 0 && detach) {
          detach()
          detach = null
          // Nobody renders the dialog any more (unmounted): drop the document listener.
          escape.sync(false)
        }
      }
    },
    openDialog() {
      const api = commands()
      if (!api) return
      editing = selectedVideo(editor)
      mode = editing ? 'edit' : 'insert'
      shownUrl = url = editing ? (api.address(editing) ?? '') : ''
      title = editing?.title ?? ''
      error = null
      open = true
      emit()
      // Editing a video is mostly about its title; adding one starts with the link.
      focusSoon(mode === 'edit' ? ids.title : ids.url)
    },
    close() {
      if (!open) return
      open = false
      error = null
      editing = null
      emit()
      editor.focus()
    },
    setUrl(value) {
      url = value
      error = null
      emit()
    },
    setTitle(value) {
      title = value
      emit()
    },
    apply() {
      const api = commands()
      if (!api) return false
      const link = url.trim()
      const text = title.trim().slice(0, MAX_TITLE) || null
      let command: Command
      if (editing && selectedVideo(editor)) {
        if (link === shownUrl.trim()) command = api.update({ title: text })
        else {
          const match = api.parse(link)
          if (!match) return fail()
          command = api.update({ ...match, title: text })
        }
      } else {
        const match = link ? api.parse(link) : null
        if (!match) return fail()
        command = api.insert({ ...match, title: text })
      }
      // Fails where a video cannot go (inside a list item's first line, say).
      if (!editor.run(command)) return fail()
      controller.close()
      return true
    },
    getTriggerProps: () => ({
      attrs: {
        type: 'button',
        'aria-label': state.videoSelected ? messages.videoEdit : messages.video,
        'aria-haspopup': 'dialog',
        'aria-expanded': String(state.open),
        disabled: !state.available,
        'data-state': state.open ? 'open' : 'closed',
      },
      on: {
        // Keep the editor's selection (it says which video to edit, and where to insert).
        mousedown: (event) => event.preventDefault(),
        click: () => controller.openDialog(),
      },
    }),
    getDialogProps: () => ({
      attrs: {
        id: ids.dialog,
        role: 'dialog',
        'aria-modal': 'true',
        'aria-labelledby': ids.heading,
      },
      on: {
        keydown: (event: UIEvent) => {
          if (event.key === 'Escape') {
            event.preventDefault()
            controller.close()
            return
          }
          if (event.key === 'Tab') trapTab(event)
        },
      },
    }),
    getBackdropProps: () => ({
      attrs: { 'aria-hidden': 'true' },
      on: { mousedown: () => controller.close() },
    }),
    getTitleProps: () => ({ attrs: { id: ids.heading }, on: {} }),
    getFormProps: () => ({
      attrs: {},
      on: {
        submit: (event) => {
          event.preventDefault()
          controller.apply()
        },
      },
    }),
    getUrlInputProps: () => ({
      attrs: {
        id: ids.url,
        type: 'text',
        inputmode: 'url',
        autocomplete: 'off',
        spellcheck: false,
        placeholder: 'https://',
        value: state.url,
        'aria-invalid': state.error ? 'true' : undefined,
        'aria-describedby': state.error ? `${ids.error} ${ids.urlHint}` : ids.urlHint,
      },
      on: { input: (event) => controller.setUrl((event.target as HTMLInputElement).value) },
    }),
    getUrlHintProps: () => ({ attrs: { id: ids.urlHint }, on: {} }),
    getTitleInputProps: () => ({
      attrs: {
        id: ids.title,
        type: 'text',
        maxlength: MAX_TITLE,
        value: state.title,
        'aria-describedby': ids.titleHint,
      },
      on: { input: (event) => controller.setTitle((event.target as HTMLInputElement).value) },
    }),
    getTitleHintProps: () => ({ attrs: { id: ids.titleHint }, on: {} }),
    getErrorProps: () => ({
      attrs: { id: ids.error, role: 'alert', hidden: !state.error },
      on: {},
    }),
    getCancelProps: () => ({
      attrs: { type: 'button' },
      on: { click: () => controller.close() },
    }),
  }
  return controller
}

function same(a: VideoDialogState, b: VideoDialogState): boolean {
  return (
    a.open === b.open &&
    a.mode === b.mode &&
    a.url === b.url &&
    a.title === b.title &&
    a.error === b.error &&
    a.available === b.available &&
    a.videoSelected === b.videoSelected &&
    a.providers === b.providers
  )
}
