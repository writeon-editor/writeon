import { defineExtension, type Extension } from '@mfsv-rte/core/extension'
import type { DOMOutputSpec, Node as PMNode } from 'prosemirror-model'

const LANGUAGE = /^[a-zA-Z0-9+#._-]{1,32}$/

function validateLanguage(value: unknown): void {
  if (value !== null && (typeof value !== 'string' || !LANGUAGE.test(value))) {
    throw new RangeError(
      '[mfsv-rte] codeBlock language must be null or a short identifier like "ts"',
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

/**
 * The node types of advanced mode, without their behaviour: task lists and
 * code blocks. Add it to `createEditor()` so documents that use these nodes
 * load and display everywhere (in basic mode the content stays visible and
 * its text editable), then turn on the behaviour with
 * `editor.enable(() => import('@mfsv-rte/advanced'))`. Small, always loaded.
 *
 * Use the same list on the server: `validate(doc, { extensions: [...basic(), advancedSchema()] })`.
 */
export const advancedSchema: () => Extension = /* @__PURE__ */ defineExtension(() => ({
  name: 'advancedSchema',
  nodes: {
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
            checked: node.attrs.checked === true,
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
}))
