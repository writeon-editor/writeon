/**
 * The node types of the advanced features (task list, code block, image,
 * table, mention) without their behaviour. Small and eager: include
 * `advancedSchema()` in the editor from the start, on the client and on the
 * server.
 *
 * @packageDocumentation
 * @module @writeon/advanced/schema
 */

import { isAllowedUrl } from '@writeon/core'
import { defineExtension, type Extension } from '@writeon/core/extension'
import type { DOMOutputSpec, Node as PMNode } from 'prosemirror-model'

const LANGUAGE = /^[a-zA-Z0-9+#._-]{1,32}$/

function validateLanguage(value: unknown): void {
  if (value !== null && (typeof value !== 'string' || !LANGUAGE.test(value))) {
    throw new RangeError(
      '[writeon] codeBlock language must be null or a short identifier like "ts"',
    )
  }
}

function languageOf(element: HTMLElement): string | null {
  const own = element.getAttribute('data-language')
  const code = element.querySelector('code')
  const fromClass = /(?:^|\s)(?:language|lang)-([^\s]+)/.exec(
    code?.className ?? element.className,
  )?.[1]
  const language = own ?? fromClass ?? null
  return language && LANGUAGE.test(language) ? language : null
}

function isChecked(element: HTMLElement): boolean {
  const data = element.getAttribute('data-checked')
  if (data !== null) return data === 'true'
  return (
    element.querySelector<HTMLInputElement>(':scope > input[type="checkbox"]')?.checked === true
  )
}

const RASTER_DATA_URL = /^data:image\/(?:png|jpeg|jpg|gif|webp);base64,[a-z0-9+/]+={0,2}$/i

/** Which image sources the schema accepts. */
export interface ImageSourceOptions {
  /**
   * Allow `data:` URLs (base64, only PNG, JPEG, GIF and WebP — never SVG,
   * which can carry scripts). Off by default: base64 bloats stored documents;
   * use an upload instead.
   */
  dataUrls?: boolean
}

/**
 * Whether `src` is acceptable for an image: http(s), a relative URL, or
 * (when enabled) a raster `data:` URL. The schema enforces this everywhere,
 * including on the server.
 */
export function isAllowedImageSrc(src: unknown, options: ImageSourceOptions = {}): boolean {
  if (typeof src !== 'string') return false
  const cleaned = src.replace(/[\u0000-\u001f\u007f-\u009f\s]/g, '')
  if (/^data:/i.test(cleaned)) return options.dataUrls === true && RASTER_DATA_URL.test(cleaned)
  return isAllowedUrl(cleaned, ['http', 'https'])
}

function validateDimension(value: unknown): void {
  if (
    value !== null &&
    (!Number.isInteger(value) || (value as number) < 1 || (value as number) > 20000)
  ) {
    throw new RangeError('[writeon] image width/height must be null or a whole number of pixels')
  }
}

function dimension(element: HTMLElement, name: 'width' | 'height'): number | null {
  const value = Number.parseInt(element.getAttribute(name) ?? '', 10)
  return Number.isInteger(value) && value >= 1 && value <= 20000 ? value : null
}

function validateSpan(value: unknown): void {
  if (!Number.isInteger(value) || (value as number) < 1 || (value as number) > 1000) {
    throw new RangeError(
      '[writeon] table cell colspan/rowspan must be a whole number from 1 to 1000',
    )
  }
}

function validateColwidth(value: unknown): void {
  const ok =
    value === null ||
    (Array.isArray(value) &&
      value.every((w) => w === 0 || (Number.isInteger(w) && w > 0 && w <= 10000)))
  if (!ok)
    throw new RangeError('[writeon] table cell colwidth must be null or a list of pixel widths')
}

// Attribute names and roles follow prosemirror-tables, which the behaviour uses.
function cellAttrs(element: HTMLElement): Record<string, unknown> {
  const span = (name: string): number => {
    const value = Number.parseInt(element.getAttribute(name) ?? '1', 10)
    return Number.isInteger(value) && value >= 1 && value <= 1000 ? value : 1
  }
  const colspan = span('colspan')
  const widths = (element.getAttribute('data-colwidth') ?? '')
    .split(',')
    .map((w) => Number.parseInt(w, 10))
  const colwidth =
    widths.length === colspan && widths.every((w) => Number.isInteger(w) && w > 0 && w <= 10000)
      ? widths
      : null
  return { colspan, rowspan: span('rowspan'), colwidth }
}

function cellDOM(tag: 'td' | 'th', node: PMNode): DOMOutputSpec {
  const { colspan, rowspan, colwidth } = node.attrs as {
    colspan: number
    rowspan: number
    colwidth: number[] | null
  }
  return [
    tag,
    {
      colspan: colspan === 1 ? null : colspan,
      rowspan: rowspan === 1 ? null : rowspan,
      'data-colwidth': colwidth ? colwidth.join(',') : null,
    },
    0,
  ]
}

const CELL_ATTRS = {
  colspan: { default: 1, validate: validateSpan },
  rowspan: { default: 1, validate: validateSpan },
  colwidth: { default: null, validate: validateColwidth },
}

const isMentionPart = (value: unknown): value is string =>
  typeof value === 'string' && value.trim() !== '' && value.length <= 200

function validateMentionPart(value: unknown): void {
  if (!isMentionPart(value)) {
    throw new RangeError(
      '[writeon] mention id and label must be non-empty strings of up to 200 characters',
    )
  }
}

/** Options for `advancedSchema()`. */
export interface AdvancedSchemaOptions {
  /** Which image sources are accepted. Default: http(s) and relative URLs, no `data:` URLs. */
  image?: ImageSourceOptions
}

/**
 * The node types of advanced mode, without their behaviour: task lists,
 * code blocks, images, tables and mentions. Add it to `createEditor()` so documents that use these nodes
 * load and display everywhere (in basic mode the content stays visible and
 * its text editable), then turn on the behaviour with
 * `editor.extend(() => import('@writeon/advanced'))`. Small, always loaded.
 *
 * Use the same list on the server: `validate(doc, { extensions: [...basic(), advancedSchema()] })`.
 */
export const advancedSchema: (options?: AdvancedSchemaOptions) => Extension =
  /* @__PURE__ */ defineExtension((options: AdvancedSchemaOptions = {}) => {
    const imageOptions = options.image ?? {}
    return {
      name: 'advancedSchema',
      nodes: {
        mention: {
          group: 'inline',
          inline: true,
          atom: true,
          attrs: {
            id: { validate: validateMentionPart },
            label: { validate: validateMentionPart },
          },
          // What getText(), Markdown and copy as plain text see.
          leafText: (node: PMNode) => `@${node.attrs.label}`,
          parseDOM: [
            {
              tag: 'span[data-type="mention"][data-id]',
              getAttrs: (node) => {
                const element = node as HTMLElement
                const id = element.getAttribute('data-id') ?? ''
                const label =
                  element.getAttribute('data-label') ?? element.textContent?.replace(/^@/, '') ?? ''
                return isMentionPart(id) && isMentionPart(label) ? { id, label } : false
              },
            },
          ],
          toDOM: (node: PMNode): DOMOutputSpec => [
            'span',
            { 'data-type': 'mention', 'data-id': node.attrs.id, 'data-label': node.attrs.label },
            `@${node.attrs.label}`,
          ],
        },
        table: {
          content: 'tableRow+',
          group: 'block',
          isolating: true,
          tableRole: 'table',
          parseDOM: [{ tag: 'table' }],
          toDOM: (): DOMOutputSpec => ['table', ['tbody', 0]],
        },
        tableRow: {
          content: '(tableCell | tableHeader)*',
          tableRole: 'row',
          parseDOM: [{ tag: 'tr' }],
          toDOM: (): DOMOutputSpec => ['tr', 0],
        },
        tableCell: {
          content: 'block+',
          attrs: CELL_ATTRS,
          isolating: true,
          tableRole: 'cell',
          parseDOM: [{ tag: 'td', getAttrs: (node) => cellAttrs(node as HTMLElement) }],
          toDOM: (node: PMNode): DOMOutputSpec => cellDOM('td', node),
        },
        tableHeader: {
          content: 'block+',
          attrs: CELL_ATTRS,
          isolating: true,
          tableRole: 'header_cell',
          parseDOM: [{ tag: 'th', getAttrs: (node) => cellAttrs(node as HTMLElement) }],
          toDOM: (node: PMNode): DOMOutputSpec => cellDOM('th', node),
        },
        image: {
          group: 'block',
          atom: true,
          draggable: true,
          attrs: {
            src: {
              validate: (value: unknown) => {
                if (!isAllowedImageSrc(value, imageOptions)) {
                  throw new RangeError('[writeon] image src must be an http(s) or relative URL')
                }
              },
            },
            // null: not described yet. "": decorative, on purpose (screen readers skip it).
            alt: { default: null, validate: 'string|null' },
            title: { default: null, validate: 'string|null' },
            width: { default: null, validate: validateDimension },
            height: { default: null, validate: validateDimension },
          },
          parseDOM: [
            {
              tag: 'img[src]',
              getAttrs: (node) => {
                const element = node as HTMLElement
                const src = element.getAttribute('src') ?? ''
                if (!isAllowedImageSrc(src, imageOptions)) return false
                return {
                  src,
                  alt: element.getAttribute('alt'),
                  title: element.getAttribute('title'),
                  width: dimension(element, 'width'),
                  height: dimension(element, 'height'),
                }
              },
            },
          ],
          toDOM: (node: PMNode): DOMOutputSpec => {
            const { src, alt, title, width, height } = node.attrs
            return [
              'img',
              {
                src,
                alt,
                title,
                width,
                height,
                // Lets a kit flag images that still need a description.
                'data-alt-missing': alt === null ? 'true' : null,
              },
            ]
          },
        },
        taskList: {
          content: 'taskItem+',
          group: 'block',
          parseDOM: [
            { tag: 'ul[data-type="taskList"]', priority: 60 },
            // GitHub's rendered Markdown.
            { tag: 'ul.contains-task-list', priority: 60 },
          ],
          toDOM: (): DOMOutputSpec => ['ul', { 'data-type': 'taskList' }, 0],
        },
        taskItem: {
          attrs: { checked: { default: false, validate: 'boolean' } },
          content: 'paragraph block*',
          defining: true,
          parseDOM: [
            {
              tag: 'li[data-type="taskItem"]',
              priority: 60,
              getAttrs: (node) => ({ checked: isChecked(node as HTMLElement) }),
              contentElement: (node) =>
                (node as HTMLElement).querySelector<HTMLElement>(':scope > div') ??
                (node as HTMLElement),
            },
            {
              tag: 'li.task-list-item',
              priority: 60,
              getAttrs: (node) => ({ checked: isChecked(node as HTMLElement) }),
            },
          ],
          // Without the advanced behaviour the checkbox is shown but disabled:
          // a click must not change what the document cannot record.
          toDOM: (node: PMNode): DOMOutputSpec => [
            'li',
            { 'data-type': 'taskItem', 'data-checked': String(node.attrs.checked) },
            [
              'input',
              {
                type: 'checkbox',
                disabled: true,
                // null leaves the attribute out: checked="false" would still be checked.
                checked: node.attrs.checked === true || null,
                contenteditable: 'false',
              },
            ],
            ['div', 0],
          ],
        },
        codeBlock: {
          attrs: { language: { default: null, validate: validateLanguage } },
          content: 'text*',
          marks: '',
          group: 'block',
          code: true,
          defining: true,
          parseDOM: [
            {
              tag: 'pre',
              preserveWhitespace: 'full',
              getAttrs: (node) => ({ language: languageOf(node as HTMLElement) }),
            },
          ],
          toDOM: (node: PMNode): DOMOutputSpec => {
            const language = node.attrs.language as string | null
            return [
              'pre',
              language ? { 'data-language': language } : {},
              ['code', language ? { class: `language-${language}` } : {}, 0],
            ]
          },
        },
      },
    }
  })
