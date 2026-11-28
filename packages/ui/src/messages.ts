/** Every text the UI shows or announces. English is built in; other languages are separate imports. */
export interface Messages {
  toolbar: string
  undo: string
  redo: string
  /** `{level}` is replaced with the heading level. */
  heading: string
  bold: string
  italic: string
  underline: string
  strike: string
  code: string
  bulletList: string
  orderedList: string
  blockquote: string
  clearFormatting: string
  link: string
  linkDialog: string
  linkUrl: string
  linkApply: string
  linkRemove: string
  linkInvalid: string
}

export const en: Messages = {
  toolbar: 'Formatting',
  undo: 'Undo',
  redo: 'Redo',
  heading: 'Heading {level}',
  bold: 'Bold',
  italic: 'Italic',
  underline: 'Underline',
  strike: 'Strikethrough',
  code: 'Code',
  bulletList: 'Bulleted list',
  orderedList: 'Numbered list',
  blockquote: 'Quote',
  clearFormatting: 'Clear formatting',
  link: 'Link',
  linkDialog: 'Edit link',
  linkUrl: 'Link address',
  linkApply: 'Apply',
  linkRemove: 'Remove link',
  linkInvalid: 'This link is not allowed. Use an http, https, mailto or tel address.',
}

/** English with any given overrides. */
export function resolveMessages(messages?: Partial<Messages>): Messages {
  return messages ? { ...en, ...messages } : en
}
