import { applyProps, type ElementProps, type Menu } from '@writeon/ui'
import { type IconName, icons } from './icons'

const SVG = 'http://www.w3.org/2000/svg'

/** Create an element with a class and children. */
export function el<K extends keyof HTMLElementTagNameMap>(
  doc: Document,
  tag: K,
  className?: string,
  children: readonly (Node | string)[] = [],
): HTMLElementTagNameMap[K] {
  const element = doc.createElement(tag)
  if (className) element.className = className
  for (const child of children) element.append(child)
  return element
}

/** A decorative Lucide icon (hidden from screen readers; the button carries the name). */
export function icon(doc: Document, name: IconName): SVGSVGElement {
  const svg = doc.createElementNS(SVG, 'svg')
  svg.setAttribute('class', 'writeon-icon')
  svg.setAttribute('viewBox', '0 0 24 24')
  svg.setAttribute('fill', 'none')
  svg.setAttribute('stroke', 'currentColor')
  svg.setAttribute('stroke-width', '2')
  svg.setAttribute('stroke-linecap', 'round')
  svg.setAttribute('stroke-linejoin', 'round')
  svg.setAttribute('aria-hidden', 'true')
  svg.setAttribute('focusable', 'false')
  // Constant markup from the generated icon table, never user input.
  svg.innerHTML = icons[name]
  return svg
}

export const hasIcon = (name: string): name is IconName => name in icons

export interface MenuView {
  /** The `.writeon-item` wrapper holding the trigger and the menu. */
  wrap: HTMLElement
  trigger: HTMLButtonElement
  /** Apply state; `triggerProps` are the (merged) props of the trigger button. */
  render(triggerProps: ElementProps): void
}

/** The list of a `createMenu()` controller, for a trigger made elsewhere. */
export function menuList(
  doc: Document,
  menu: Menu,
  // Extra content before an item's label, such as a colour swatch.
  decorate?: (item: Menu['items'][number]) => Node | null,
): { list: HTMLElement; render(): void } {
  const list = el(doc, 'div', 'writeon-menu')
  const options = menu.items.map((item) => {
    // Choices show a check mark; actions show their icon, if there is one.
    const lead = item.isActive
      ? el(doc, 'span', 'writeon-menu-check', [icon(doc, 'check')])
      : hasIcon(item.id)
        ? icon(doc, item.id)
        : el(doc, 'span', 'writeon-menu-check')
    const extra = decorate?.(item)
    const option = el(doc, 'div', 'writeon-menu-item', [
      lead,
      ...(extra ? [extra] : []),
      el(doc, 'span', '', [item.label]),
    ])
    option.setAttribute('data-item', item.id)
    list.append(option)
    return { item, option }
  })
  return {
    list,
    render() {
      list.hidden = !menu.getState().open
      applyProps(list, menu.getMenuProps())
      for (const { item, option } of options) applyProps(option, menu.getItemProps(item.id))
    },
  }
}

/** DOM for a `createMenu()` controller: a trigger button and its menu below it. */
export function menuView(
  doc: Document,
  menu: Menu,
  triggerClass: string,
  triggerChildren: readonly (Node | string)[],
  decorate?: (item: Menu['items'][number]) => Node | null,
): MenuView {
  const trigger = el(doc, 'button', `writeon-button ${triggerClass}`, triggerChildren)
  const { list, render } = menuList(doc, menu, decorate)
  return {
    wrap: el(doc, 'span', 'writeon-item writeon-menu-wrap', [trigger, list]),
    trigger,
    render(triggerProps) {
      applyProps(trigger, triggerProps)
      render()
    },
  }
}
