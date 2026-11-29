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
  svg.setAttribute('class', 'rte-icon')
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
