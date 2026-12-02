import type { Editor, HeadingLevel } from '@writeon/core'
import {
  applyProps,
  type BasicToolbarItemId,
  basicBlockTypeItems,
  basicToolbarItems,
  createLinkPopover,
  createMenu,
  createToolbar,
  createTooltip,
  displayShortcut,
  type ElementProps,
  type Messages,
  mergeElementProps,
  resolveMessages,
} from '@writeon/ui'
import { el, hasIcon, icon, menuView } from './dom'
import { registerHost, type ToolbarHost } from './registry'

/** Options for `mountToolbar()`. */
export interface KitToolbarOptions {
  /** UI texts, e.g. `uz` from `@writeon/ui/locales/uz`. Default English. */
  messages?: Partial<Messages>
  /** Show the "Text style" menu (paragraph, headings). Default true. */
  blockTypes?: boolean
  /** Heading levels in that menu. Match `basic({ heading: { levels } })`. Default [1, 2, 3]. */
  headingLevels?: readonly HeadingLevel[]
  /** Show the link button and form. Default true. Set `false` for the `Mod-k` shortcut too. */
  link?: boolean
  /** Buttons to leave out, by id (e.g. `['underline', 'code']`). */
  exclude?: readonly BasicToolbarItemId[]
  /** Prefix for element ids, needed when several editors share a page. Default: generated. */
  idPrefix?: string
  /**
   * On touch screens (`pointer: coarse`), dock the toolbar above the on-screen
   * keyboard while the editor has focus, scrolling sideways. Default true.
   */
  mobile?: boolean
}

/** A mounted toolbar, returned by `mountToolbar()`. */
export interface KitToolbar {
  /** Remove the toolbar and stop listening to the editor. */
  destroy(): void
}

let counter = 0

/**
 * Mount the default kit's toolbar into `target`: undo/redo, text style menu,
 * marks, lists, quote, clear formatting and link, with tooltips. Built on
 * `@writeon/ui`, so it has the same keyboard support and ARIA. Styles come
 * from `@writeon/kit/style.css`.
 *
 * @example
 * ```ts
 * import '@writeon/kit/style.css'
 * const toolbar = mountToolbar(document.querySelector('#toolbar'), editor, { messages: uz })
 * ```
 */
export function mountToolbar(
  target: HTMLElement,
  editor: Editor,
  options: KitToolbarOptions = {},
): KitToolbar {
  const doc = target.ownerDocument
  const messages = resolveMessages(options.messages)
  const prefix = options.idPrefix ?? `writeon-kit-${++counter}`
  const exclude = new Set<string>(options.exclude ?? [])
  const items = basicToolbarItems({ messages }).filter(
    (item) => !item.id.startsWith('heading') && !exclude.has(item.id),
  )
  const toolbar = createToolbar(editor, { items, messages, title: false })
  const tooltip = createTooltip({ idPrefix: `${prefix}-tip` })
  const blockMenu =
    options.blockTypes === false
      ? null
      : createMenu(editor, {
          items: basicBlockTypeItems({
            messages,
            ...(options.headingLevels ? { levels: options.headingLevels } : {}),
          }),
          label: messages.blockType,
          idPrefix: `${prefix}-block`,
        })
  const link =
    options.link === false
      ? null
      : createLinkPopover(editor, { messages, title: false, idPrefix: `${prefix}-link` })

  // --- DOM ------------------------------------------------------------------
  const root = el(doc, 'div', 'writeon-kit-toolbar')
  const bar = el(doc, 'div', 'writeon-toolbar')
  const tip = el(doc, 'span', 'writeon-tooltip')
  const renders: (() => void)[] = []
  const wraps = new Map<string, HTMLElement>()
  const tipText = new Map<string, string>()

  const separator = (): HTMLElement => {
    const span = el(doc, 'span', 'writeon-separator')
    span.setAttribute('aria-hidden', 'true')
    return span
  }

  function addButton(
    id: string,
    label: string,
    shortcut: string | undefined,
    props: () => ElementProps,
  ): HTMLButtonElement {
    const button = el(doc, 'button', 'writeon-button')
    if (hasIcon(id)) button.append(icon(doc, id))
    const wrap = el(doc, 'span', 'writeon-item', [button])
    wraps.set(id, wrap)
    tipText.set(id, shortcut ? `${label}  ${displayShortcut(shortcut)}` : label)
    bar.append(wrap)
    renders.push(() => applyProps(button, mergeElementProps(props(), tooltip.getTriggerProps(id))))
    return button
  }

  let lastGroup: string | undefined
  let blockMenuPlaced = false
  const placeBlockMenu = (): void => {
    if (!blockMenu || blockMenuPlaced) return
    blockMenuPlaced = true
    const text = el(doc, 'span', 'writeon-select-label')
    const view = menuView(doc, blockMenu, 'writeon-select', [text, icon(doc, 'chevronDown')])
    wraps.set('blockType', view.wrap)
    tipText.set('blockType', messages.blockType)
    bar.append(view.wrap)
    renders.push(() => {
      text.textContent = blockMenu.getState().selected?.label ?? messages.blockType
      view.render(
        mergeElementProps(
          toolbar.getCustomItemProps('blockType', blockMenu.getTriggerProps()),
          tooltip.getTriggerProps('blockType'),
        ),
      )
    })
  }

  for (const item of items) {
    // The text style menu sits after undo/redo, before the marks.
    if (blockMenu && !blockMenuPlaced && item.group !== 'history') {
      if (lastGroup !== undefined) bar.append(separator())
      placeBlockMenu()
      lastGroup = 'blockType'
    }
    if (lastGroup !== undefined && item.group !== lastGroup) bar.append(separator())
    lastGroup = item.group
    addButton(item.id, item.label, item.shortcut, () => toolbar.getItemProps(item.id))
  }
  if (blockMenu && !blockMenuPlaced) {
    if (lastGroup !== undefined) bar.append(separator())
    placeBlockMenu()
  }

  let form: HTMLFormElement | null = null
  if (link) {
    if (bar.childNodes.length > 0) bar.append(separator())
    addButton('link', messages.link, 'Mod-k', () =>
      toolbar.getCustomItemProps('link', link.getTriggerProps()),
    )
    form = el(doc, 'form', 'writeon-link-form')
    const input = el(doc, 'input', 'writeon-input')
    const apply = el(doc, 'button', 'writeon-primary', [messages.linkApply])
    apply.type = 'submit'
    const remove = el(doc, 'button', 'writeon-secondary', [messages.linkRemove])
    const error = el(doc, 'p', 'writeon-error')
    form.append(input, apply, remove, error)
    const linkForm = form
    renders.push(() => {
      const state = link.getState()
      linkForm.hidden = !state.open
      applyProps(linkForm, link.getFormProps())
      applyProps(input, link.getInputProps())
      applyProps(remove, link.getRemoveProps())
      applyProps(error, link.getErrorProps())
      error.textContent = state.error ?? ''
    })
  }

  // Last, so it runs after the items added by extensions.
  const tooltipRender = (): void => {
    const active = tooltip.getState().activeId
    // No tooltip over an open menu, form or dialog.
    const covered = wraps.get(active ?? '')?.querySelector('[aria-expanded="true"]')
    if (!active || covered) {
      tip.remove()
      return
    }
    applyProps(tip, tooltip.getTooltipProps(active))
    tip.textContent = tipText.get(active) ?? ''
    wraps.get(active)?.append(tip)
  }

  applyProps(bar, toolbar.getRootProps())
  root.append(bar)
  if (form) root.append(form)
  target.append(root)

  const render = (): void => {
    for (const fn of renders) fn()
    tooltipRender()
  }

  const host: ToolbarHost = {
    editor,
    doc,
    toolbar,
    tooltip,
    prefix,
    render,
    addGroup(slots, groupRender) {
      const added: HTMLElement[] = bar.childNodes.length > 0 ? [separator()] : []
      for (const slot of slots) {
        wraps.set(slot.id, slot.wrap)
        tipText.set(slot.id, slot.tip)
        added.push(slot.wrap)
      }
      bar.append(...added)
      renders.push(groupRender)
      render()
      return () => {
        for (const element of added) element.remove()
        for (const slot of slots) {
          wraps.delete(slot.id)
          tipText.delete(slot.id)
        }
        renders.splice(renders.indexOf(groupRender), 1)
      }
    },
  }

  const offs = [toolbar, tooltip, ...(blockMenu ? [blockMenu] : []), ...(link ? [link] : [])].map(
    (c) => c.subscribe(render),
  )
  if (options.mobile !== false) offs.push(dockOnTouch(root, editor))
  render()
  offs.push(registerHost(host))

  return {
    destroy() {
      for (const off of offs) off()
      root.remove()
    },
  }
}

/**
 * On touch screens, keep the toolbar above the on-screen keyboard while the
 * editor (or the toolbar itself) has focus: `data-docked` plus
 * `--writeon-keyboard`, the keyboard's height read from `visualViewport`.
 */
function dockOnTouch(root: HTMLElement, editor: Editor): () => void {
  const win = root.ownerDocument.defaultView
  const coarse = win?.matchMedia?.('(pointer: coarse)')
  if (!win || !coarse) return () => {}
  const viewport = win.visualViewport
  let docked = false
  const place = (): void => {
    const keyboard = viewport
      ? Math.max(0, win.innerHeight - viewport.height - viewport.offsetTop)
      : 0
    root.style.setProperty('--writeon-keyboard', `${keyboard}px`)
  }
  const update = (): void => {
    const want =
      coarse.matches &&
      (editor.getSnapshot().focused || root.contains(root.ownerDocument.activeElement))
    if (want !== docked) {
      docked = want
      if (want) root.setAttribute('data-docked', '')
      else root.removeAttribute('data-docked')
    }
    if (want) place()
  }
  // Focus moving from the editor into the toolbar passes through "nothing focused".
  const later = (): void => {
    setTimeout(update, 0)
  }
  const off = editor.subscribe(update)
  root.addEventListener('focusout', later)
  viewport?.addEventListener('resize', place)
  viewport?.addEventListener('scroll', place)
  update()
  return () => {
    off()
    root.removeEventListener('focusout', later)
    viewport?.removeEventListener('resize', place)
    viewport?.removeEventListener('scroll', place)
  }
}
