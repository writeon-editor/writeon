/** Every text the UI shows or announces. English is built in; other languages are separate imports. */
export interface Messages {
  /** Accessible name of the main toolbar. */
  toolbar: string
  /** Name of the block type menu. */
  blockType: string
  /** Block type menu item for a plain paragraph. */
  paragraph: string
  /** Undo button label. */
  undo: string
  /** Redo button label. */
  redo: string
  /** `{level}` is replaced with the heading level. */
  heading: string
  /** Bold button label. */
  bold: string
  /** Italic button label. */
  italic: string
  /** Underline button label. */
  underline: string
  /** Strikethrough button label. */
  strike: string
  /** Inline code button label. */
  code: string
  /** Bulleted list button label. */
  bulletList: string
  /** Numbered list button label. */
  orderedList: string
  /** Quote button label. */
  blockquote: string
  /** Clear formatting button label. */
  clearFormatting: string
  /** Link popover trigger label. */
  link: string
  /** Accessible name of the link form. */
  linkDialog: string
  /** Label of the link address input. */
  linkUrl: string
  /** Button that applies the link. */
  linkApply: string
  /** Button that removes the link. */
  linkRemove: string
  /** Error shown when the link address is not allowed. */
  linkInvalid: string
  /** Trigger and dialog title when adding an image. */
  image: string
  /** Trigger and dialog title when an image is selected. */
  imageEdit: string
  /** Label of the image address input. */
  imageUrl: string
  /** Label of the alternative text input. */
  imageAlt: string
  /** Hint under the alternative text input. */
  imageAltHint: string
  /** Label of the "decorative image" checkbox. */
  imageDecorative: string
  /** Error shown when there is no alternative text and the image is not marked decorative. */
  imageAltRequired: string
  /** Error shown when the image address is not allowed. */
  imageInvalid: string
  /** Submit button when adding an image. */
  imageInsert: string
  /** Submit button when editing an image. */
  imageSave: string
  /** Cancel button in dialogs. */
  cancel: string
  /** `{count}` is replaced with the number of options in a suggestion list. */
  suggestionCount: string
  /** Task list button label. */
  taskList: string
  /** Code block button label. */
  codeBlock: string
  /** Name of the table actions menu. */
  table: string
  /** Label of the insert table button and slash command. */
  insertTable: string
  /** Table menu item. */
  addRowBefore: string
  /** Table menu item. */
  addRowAfter: string
  /** Table menu item. */
  addColumnBefore: string
  /** Table menu item. */
  addColumnAfter: string
  /** Table menu item that turns the header row on or off. */
  toggleHeaderRow: string
  /** Table menu item. */
  mergeCells: string
  /** Table menu item. */
  splitCell: string
  /** Table menu item. */
  deleteRow: string
  /** Table menu item. */
  deleteColumn: string
  /** Table menu item. */
  deleteTable: string
  /** Image menu item that opens the file picker. */
  imageUpload: string
  /** Menu item that opens the image dialog to add an image by address. */
  imageFromUrl: string
  /** Accessible label of the placeholder shown while an image uploads. */
  imageUploading: string
  /** Label of the toolbar's Image button and menu while an image is selected. */
  imageOptions: string
  /** Image menu item that sizes the selected image to its natural size. */
  imageOriginalSize: string
  /** Image menu item that sizes the image to a part of its natural size. `{percent}` is the number, such as 50. */
  imageScale: string
  /** Button in the image toolbar that removes the selected image. */
  imageDelete: string
  /** `{name}` is replaced with the file name. */
  uploadType: string
  /** Error when a file is too large. `{name}` is replaced with the file name. */
  uploadSize: string
  /** Error when an upload fails. `{name}` is replaced with the file name. */
  uploadFailed: string
  /** Name of the slash command list. */
  commands: string
  /** Name of the mention list. */
  mentions: string
  /** Name of the toolbar next to selected text. */
  selectionToolbar: string
  /** Font family menu. */
  fontFamily: string
  /** The menu choice that removes the font (the editor's own). */
  defaultFont: string
  /** Text colour menu. */
  textColor: string
  /** The menu choice that removes the colour. */
  defaultColor: string
  /** Highlight (background colour) menu. */
  highlight: string
  /** The menu choice that removes the highlight. */
  defaultHighlight: string
  /** Align left button. */
  alignLeft: string
  /** Center button. */
  alignCenter: string
  /** Align right button. */
  alignRight: string
  /** Text alignment menu item. */
  alignJustify: string
  /** Name of the text alignment menu. */
  textAlign: string
  /** Video button, `/` command and dialog title when adding a video. */
  video: string
  /** Video button and dialog title while a video is selected. */
  videoEdit: string
  /** Label of the video link input. */
  videoUrl: string
  /** Hint under the link input. `{providers}` is the list of accepted sites, such as "YouTube, Vimeo". */
  videoUrlHint: string
  /** Label of the video title input. */
  videoTitle: string
  /** Hint under the title input. */
  videoTitleHint: string
  /** Error when no provider recognises the link. `{providers}` as in `videoUrlHint`. */
  videoInvalid: string
  /** Submit button when adding a video. */
  videoInsert: string
  /** Submit button when editing a video. */
  videoSave: string
  /** Name of the toolbar next to the selected video. */
  videoOptions: string
  /** Button in the video toolbar that removes the selected video. */
  videoDelete: string
}

/** The built-in English messages. */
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
  taskList: 'Task list',
  codeBlock: 'Code block',
  table: 'Table',
  insertTable: 'Insert table',
  addRowBefore: 'Add row above',
  addRowAfter: 'Add row below',
  addColumnBefore: 'Add column left',
  addColumnAfter: 'Add column right',
  toggleHeaderRow: 'Header row',
  mergeCells: 'Merge cells',
  splitCell: 'Split cell',
  deleteRow: 'Delete row',
  deleteColumn: 'Delete column',
  deleteTable: 'Delete table',
  imageUpload: 'Upload from device',
  imageFromUrl: 'Add by address',
  imageUploading: 'Uploading image',
  imageOptions: 'Image options',
  imageOriginalSize: 'Original size',
  imageScale: '{percent}%',
  imageDelete: 'Delete image',
  uploadType: '“{name}”: this file type is not allowed',
  uploadSize: '“{name}” is too large',
  uploadFailed: '“{name}” could not be uploaded',
  commands: 'Commands',
  mentions: 'People',
  selectionToolbar: 'Selected text',
  fontFamily: 'Font',
  defaultFont: 'Default font',
  textColor: 'Text color',
  defaultColor: 'Default color',
  highlight: 'Highlight',
  defaultHighlight: 'No highlight',
  alignLeft: 'Align left',
  alignCenter: 'Center',
  alignRight: 'Align right',
  alignJustify: 'Justify',
  textAlign: 'Text alignment',
  video: 'Video',
  videoEdit: 'Edit video',
  videoUrl: 'Video link',
  videoUrlHint: 'A link from {providers}.',
  videoTitle: 'Title',
  videoTitleHint: 'What the video is about, for people using screen readers.',
  videoInvalid: 'This link is not supported. Use a link from {providers}.',
  videoInsert: 'Insert',
  videoSave: 'Save',
  videoOptions: 'Video options',
  videoDelete: 'Delete video',
}

/** English with any given overrides. */
export function resolveMessages(messages?: Partial<Messages>): Messages {
  return messages ? { ...en, ...messages } : en
}
