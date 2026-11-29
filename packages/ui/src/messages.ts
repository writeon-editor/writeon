/** Every text the UI shows or announces. English is built in; other languages are separate imports. */
export interface Messages {
  toolbar: string
  /** Name of the block type menu. */
  blockType: string
  paragraph: string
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
  /** Trigger and dialog title when adding an image. */
  image: string
  /** Trigger and dialog title when an image is selected. */
  imageEdit: string
  imageUrl: string
  imageAlt: string
  imageAltHint: string
  imageDecorative: string
  imageAltRequired: string
  imageInvalid: string
  imageInsert: string
  imageSave: string
  cancel: string
  /** `{count}` is replaced with the number of options in a suggestion list. */
  suggestionCount: string
}

export const en: Messages = {
  toolbar: 'Formatting',
  blockType: 'Text style',
  paragraph: 'Normal text',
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
  image: 'Image',
  imageEdit: 'Edit image',
  imageUrl: 'Image address',
  imageAlt: 'Alternative text',
  imageAltHint: 'Describe what the image shows, for people who cannot see it.',
  imageDecorative: 'Decorative image (screen readers skip it)',
  imageAltRequired: 'Describe the image, or mark it as decorative.',
  imageInvalid: 'This image address is not allowed. Use an http or https address.',
  imageInsert: 'Insert',
  imageSave: 'Save',
  cancel: 'Cancel',
  suggestionCount: '{count} suggestions',
}

/** English with any given overrides. */
export function resolveMessages(messages?: Partial<Messages>): Messages {
  return messages ? { ...en, ...messages } : en
}
