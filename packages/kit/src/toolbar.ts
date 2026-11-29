import type { Editor } from '@mfsv-rte/core'
import {
  applyProps,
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
} from '@mfsv-rte/ui'
import { el, hasIcon, icon } from './dom'

export interface KitToolbarOptions {
  /** UI texts, e.g. `uz` from `@mfsv-rte/ui/locales/uz`. Default English. */
  messages?: Partial<Messages>
  /** Show the "Text style" menu (paragraph, headings). Default true. */
  blockTypes?: boolean
  /** Heading levels in that menu. Match `basic({ heading: { levels } })`. Default [1, 2, 3]. */
  headingLevels?: readonly number[]
  /** Show the link button and form. Default true. Set `false` for the `Mod-k` shortcut too. */
  link?: boolean
  /** Buttons to leave out, by id (e.g. `['underline', 'code']`). */
  exclude?: readonly string[]
  /** Prefix for element ids, needed when several editors share a page. Default: generated. */
  idPrefix?: string
}

export interface KitToolbar {
  /** Remove the toolbar and stop listening to the editor. */
  destroy(): void
}

let counter = 0

/**
 * Mount the default kit's toolbar into `target`: undo/redo, text style menu,
 * marks, lists, quote, clear formatting and link, with tooltips. Built on
 * `@mfsv-rte/ui`, so it has the same keyboard support and ARIA. Styles come
 * from `@mfsv-rte/kit/style.css`.
 *
 * @example
 * ```ts
 * import '@mfsv-rte/kit/style.css'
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
  const prefix = options.idPrefix ?? `rte-kit-${++counter}`
  const exclude = new Set(options.exclude ?? [])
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
  const root = el(doc, 'div', 'rte-kit-toolbar')
  const bar = el(doc, 'div', 'rte-toolbar')
  const tip = el(doc, 'span', 'rte-tooltip')
  const renders: (() => void)[] = []
  const wraps = new Map<string, HTMLElement>()
  const tipText = new Map<string, string>()

  const separator = (): HTMLElement => {
    const span = el(doc, 'span', 'rte-separator')
    span.setAttribute('aria-hidden', 'true')
    return span
  }

  function addButton(
    id: string,
    label: string,
    shortcut: string | undefined,
    props: () => ElementProps,
  ): HTMLButtonElement {
    const button = el(doc, 'button', 'rte-button')
    if (hasIcon(id)) button.append(icon(doc, id))
    const wrap = el(doc, 'span', 'rte-item', [button])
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
    const trigger = el(doc, 'button', 'rte-button rte-select')
    const text = el(doc, 'span', 'rte-select-label')
    trigger.append(text, icon(doc, 'chevronDown'))
    const menu = el(doc, 'div', 'rte-menu')
    const options = blockMenu.items.map((item) => {
      const check = el(doc, 'span', 'rte-menu-check', [icon(doc, 'check')])
      const option = el(doc, 'div', 'rte-menu-item', [check, el(doc, 'span', '', [item.label])])
      option.setAttribute('data-item', item.id)
      menu.append(option)
      return { item, option }
    })
    const wrap = el(doc, 'span', 'rte-item rte-menu-wrap', [trigger, menu])
    wraps.set('blockType', wrap)
    tipText.set('blockType', messages.blockType)
    bar.append(wrap)
    renders.push(() => {
      const state = blockMenu.getState()
      text.textContent = state.selected?.label ?? messages.blockType
      applyProps(
        trigger,
        mergeElementProps(
          toolbar.getCustomItemProps('blockType', blockMenu.getTriggerProps()),
          tooltip.getTriggerProps('blockType'),
        ),
      )
      menu.hidden = !state.open
      applyProps(menu, blockMenu.getMenuProps())
      for (const { item, option } of options) applyProps(option, blockMenu.getItemProps(item.id))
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
    form = el(doc, 'form', 'rte-link-form')
    const input = el(doc, 'input', 'rte-input')
    const apply = el(doc, 'button', 'rte-primary', [messages.linkApply])
    apply.type = 'submit'
    const remove = el(doc, 'button', 'rte-secondary', [messages.linkRemove])
    const error = el(doc, 'p', 'rte-error')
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

  renders.push(() => {
    const active = tooltip.getState().activeId
    // No tooltip over an open menu or form.
    const covered =
      (active === 'blockType' && blockMenu?.getState().open) ||
      (active === 'link' && link?.getState().open)
    if (!active || covered) {
      tip.remove()
      return
    }
    applyProps(tip, tooltip.getTooltipProps(active))
    tip.textContent = tipText.get(active) ?? ''
    wraps.get(active)?.append(tip)
  })

  applyProps(bar, toolbar.getRootProps())
  root.append(bar)
  if (form) root.append(form)
  target.append(root)

  const render = (): void => {
    for (const fn of renders) fn()
  }
  const offs = [toolbar, tooltip, ...(blockMenu ? [blockMenu] : []), ...(link ? [link] : [])].map(
    (c) => c.subscribe(render),
  )
  render()

  return {
    destroy() {
      for (const off of offs) off()
      root.remove()
    },
  }
}
