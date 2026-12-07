/**
 * The kit's video UI: the add/edit dialog and the toolbar next to a selected
 * video. Loaded by `mountAdvanced()` only when the editor has `video()`, so
 * pages without videos never download it (and the `<writeon-editor>` CDN
 * build, which has no videos, leaves it out).
 *
 * @internal
 */

import type { Command, Editor } from '@writeon/core'
import {
  applyProps,
  createBubbleMenu,
  createToolbar,
  createVideoDialog,
  formatMessage,
  type Messages,
  type ToolbarItem,
  type VideoDialog,
} from '@writeon/ui'
import { el, icon } from './dom'
import { follow } from './float'

/** Options from `mountAdvanced()`. */
export interface KitVideoOptions {
  messages: Messages
  /** Prefix for element ids. */
  prefix: string
}

/** The mounted video UI. */
export interface KitVideo {
  readonly dialog: VideoDialog
  destroy(): void
}

/** Mount the video dialog (and the toolbar next to a selected video) into `target`. */
export function mountVideo(
  target: HTMLElement,
  editor: Editor,
  options: KitVideoOptions,
): KitVideo {
  const doc = target.ownerDocument
  const m = options.messages
  const offs: (() => void)[] = []
  const added: HTMLElement[] = []
  const add = <T extends HTMLElement>(element: T): T => {
    target.append(element)
    added.push(element)
    return element
  }

  // --- dialog -----------------------------------------------------------------
  const dialog = createVideoDialog(editor, { messages: m, idPrefix: `${options.prefix}-video` })
  {
    const backdrop = add(el(doc, 'div', 'writeon-backdrop'))
    const title = el(doc, 'h2', 'writeon-dialog-title')
    const url = el(doc, 'input', 'writeon-input')
    const providers = dialog.getState().providers.join(', ')
    const urlHint = el(doc, 'p', 'writeon-hint', [
      providers ? formatMessage(m.videoUrlHint, { providers }) : '',
    ])
    const name = el(doc, 'input', 'writeon-input')
    const nameHint = el(doc, 'p', 'writeon-hint', [m.videoTitleHint])
    const error = el(doc, 'p', 'writeon-error')
    const cancel = el(doc, 'button', 'writeon-secondary', [m.cancel])
    const submit = el(doc, 'button', 'writeon-primary')
    submit.type = 'submit'
    const form = el(doc, 'form', 'writeon-dialog-form', [
      el(doc, 'label', 'writeon-field', [el(doc, 'span', '', [m.videoUrl]), url]),
      urlHint,
      el(doc, 'label', 'writeon-field', [el(doc, 'span', '', [m.videoTitle]), name]),
      nameHint,
      error,
      el(doc, 'div', 'writeon-dialog-actions', [cancel, submit]),
    ])
    const panel = add(el(doc, 'div', 'writeon-dialog writeon-video-dialog', [title, form]))
    const render = (): void => {
      const state = dialog.getState()
      backdrop.hidden = panel.hidden = !state.open
      title.textContent = state.mode === 'edit' ? m.videoEdit : m.video
      submit.textContent = state.mode === 'edit' ? m.videoSave : m.videoInsert
      error.textContent = state.error ?? ''
      applyProps(backdrop, dialog.getBackdropProps())
      applyProps(panel, dialog.getDialogProps())
      applyProps(title, dialog.getTitleProps())
      applyProps(form, dialog.getFormProps())
      applyProps(url, dialog.getUrlInputProps())
      applyProps(urlHint, dialog.getUrlHintProps())
      applyProps(name, dialog.getTitleInputProps())
      applyProps(nameHint, dialog.getTitleHintProps())
      applyProps(error, dialog.getErrorProps())
      applyProps(cancel, dialog.getCancelProps())
    }
    offs.push(dialog.subscribe(render))
    render()
  }

  // --- toolbar next to the selected video ---------------------------------------
  {
    // Also on touch screens, like the image toolbar.
    const bubble = createBubbleMenu(editor, {
      node: 'video',
      idPrefix: `${options.prefix}-video-bar`,
    })
    const deleteVideo: Command = (state, dispatch) => {
      if ((state.selection as { node?: { type: { name: string } } }).node?.type.name !== 'video')
        return false
      if (dispatch) {
        dispatch(state.tr.deleteSelection().scrollIntoView())
        // The toolbar goes away with the video: keep the keyboard in the editor.
        editor.focus()
      }
      return true
    }
    const items: ToolbarItem[] = [
      {
        id: 'pencil',
        label: `${m.videoEdit}…`,
        group: 'edit',
        command: () => (_state, dispatch) => {
          if (dispatch) dialog.openDialog()
          return true
        },
      },
      { id: 'trash', label: m.videoDelete, group: 'delete', command: () => deleteVideo },
    ]
    const bar = createToolbar(editor, { items, messages: m, label: m.videoOptions })
    const row = el(doc, 'div', 'writeon-toolbar')
    const buttons = items.map((item) => {
      const button = el(doc, 'button', 'writeon-button', [icon(doc, item.id as 'pencil' | 'trash')])
      row.append(button)
      return [item.id, button] as const
    })
    const box = add(el(doc, 'div', 'writeon-popup writeon-bubble writeon-video-bar', [row]))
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

  return {
    dialog,
    destroy() {
      // Unsubscribing also drops the dialog's Escape listener on the document.
      for (const off of offs) off()
      for (const element of added) element.remove()
    },
  }
}
