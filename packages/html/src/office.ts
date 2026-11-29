import { defineExtension, type Extension } from '@mfsv-rte/core/extension'
import { Plugin } from 'prosemirror-state'

const WORD = /urn:schemas-microsoft-com:office|class="?Mso|mso-list/i
// Numbers, letters or roman numerals followed by "." or ")": an ordered list.
const ORDERED_MARKER = /^\(?([0-9]{1,9}|[a-zA-Z]{1,6})[.)]/

interface ListItem {
  element: HTMLElement
  level: number
  ordered: boolean
  start: number
}

/**
 * Rewrite HTML pasted from Microsoft Word so it parses well: Word writes
 * lists as paragraphs styled `mso-list` with a typed-out marker, not as
 * `<ul>`/`<ol>`. Those become real, nested lists; Word-only markup (`<o:p>`,
 * conditional comments, marker spans) is removed. Other HTML is returned
 * unchanged. Needs a DOM (it runs in the browser, on paste).
 */
export function cleanOfficeHTML(html: string, doc: Document = document): string {
  if (!WORD.test(html)) return html
  const template = doc.createElement('template')
  template.innerHTML = html.replace(/<\/?o:p>/gi, '')
  const root = template.content

  const items = Array.from(root.querySelectorAll<HTMLElement>('p, li, h1, h2, h3, h4, h5, h6'))
  const listItems = new Map<HTMLElement, ListItem>()
  for (const element of items) {
    const style = element.getAttribute('style') ?? ''
    const match = /mso-list:\s*l\d+\s+level(\d+)/i.exec(style)
    if (!match) continue
    const marker = takeMarker(element)
    const ordered = ORDERED_MARKER.exec(marker)
    const number = ordered?.[1] && /^\d+$/.test(ordered[1]) ? Number(ordered[1]) : 1
    listItems.set(element, {
      element,
      level: Number(match[1]),
      ordered: ordered !== null,
      start: number,
    })
  }

  // Group runs of consecutive list paragraphs (siblings) into nested lists.
  const done = new Set<HTMLElement>()
  for (const item of listItems.values()) {
    if (done.has(item.element)) continue
    const run: ListItem[] = []
    let node: Element | null = item.element
    while (node && listItems.has(node as HTMLElement)) {
      const current = listItems.get(node as HTMLElement) as ListItem
      run.push(current)
      done.add(current.element)
      node = node.nextElementSibling
    }
    const fragment = buildLists(run, doc)
    item.element.before(fragment)
    for (const each of run) each.element.remove()
  }

  // Comments (including Word's conditional ones) carry nothing to keep.
  removeComments(root)
  return template.innerHTML
}

function takeMarker(element: HTMLElement): string {
  let marker = ''
  // Word marks the typed-out bullet or number with mso-list:Ignore, often
  // wrapped in <!--[if !supportLists]--> ... <!--[endif]-->.
  for (const span of Array.from(element.querySelectorAll<HTMLElement>('span'))) {
    if (/mso-list:\s*Ignore/i.test(span.getAttribute('style') ?? '')) {
      marker += span.textContent ?? ''
      span.remove()
    }
  }
  return marker.replace(/ /g, ' ').trim()
}

function buildLists(run: readonly ListItem[], doc: Document): DocumentFragment {
  const fragment = doc.createDocumentFragment()
  const stack: { level: number; list: HTMLElement }[] = []
  for (const item of run) {
    while (stack.length > 0 && item.level < (stack[stack.length - 1]?.level ?? 0)) stack.pop()
    let top = stack[stack.length - 1]
    // A different list kind at the same level starts a new list.
    if (top && top.level === item.level && (top.list.tagName === 'OL') !== item.ordered) {
      stack.pop()
      top = stack[stack.length - 1]
    }
    if (!top || item.level > top.level) {
      const list = doc.createElement(item.ordered ? 'ol' : 'ul')
      if (item.ordered && item.start !== 1) list.setAttribute('start', String(item.start))
      const parentItem = top?.list.lastElementChild
      if (parentItem) parentItem.append(list)
      else fragment.append(list)
      top = { level: item.level, list }
      stack.push(top)
    }
    const li = doc.createElement('li')
    const paragraph = doc.createElement(item.element.tagName === 'LI' ? 'p' : item.element.tagName)
    paragraph.append(...Array.from(item.element.childNodes))
    li.append(paragraph)
    top.list.append(li)
  }
  return fragment
}

function removeComments(root: Node): void {
  for (const child of Array.from(root.childNodes)) {
    if (child.nodeType === 8) child.remove()
    else removeComments(child)
  }
}

/**
 * Paste from Microsoft Word with working lists: bulleted and numbered lists,
 * including nested ones, arrive as real lists instead of paragraphs with a
 * typed-out bullet. Opt-in; other pastes are untouched.
 *
 * @example
 * ```ts
 * import { officePaste } from '@mfsv-rte/html'
 * createEditor({ extensions: [...basic(), officePaste()], label: 'Text' })
 * ```
 */
export const officePaste: () => Extension = /* @__PURE__ */ defineExtension(() => ({
  name: 'officePaste',
  plugins: () => [new Plugin({ props: { transformPastedHTML: (html) => cleanOfficeHTML(html) } })],
}))
