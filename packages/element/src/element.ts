import type { UploadFn } from '@writeon/advanced'
import { advancedSchema } from '@writeon/advanced/schema'
import {
  createEditor,
  type DocJSON,
  type Editor,
  type EditorLabel,
  SCHEMA_VERSION,
} from '@writeon/core'
import type { Extension } from '@writeon/core/extension'
import { basic } from '@writeon/core/presets'
import { fromHTML, toHTML } from '@writeon/html'
import { type KitToolbar, mountToolbar } from '@writeon/kit'
import type { Messages } from '@writeon/ui'
import ru from '@writeon/ui/locales/ru'
import uz from '@writeon/ui/locales/uz'

/** What the form submits: `html` (default) or the document as `json`. */
export type WriteonFormat = 'html' | 'json'

const locales: Record<string, Partial<Messages>> = { en: {}, uz, ru }

/** "Please fill in this field", for `required`. */
const valueMissing: Record<string, string> = {
  en: 'Please fill in this field.',
  uz: "Iltimos, bu maydonni to'ldiring.",
  ru: 'Пожалуйста, заполните это поле.',
}

// Defining the class must not fail where there is no DOM (SSR, Node tests):
// it is only registered in a browser.
const Base = (typeof HTMLElement === 'undefined' ? class {} : HTMLElement) as typeof HTMLElement

let counter = 0

/**
 * `<writeon-editor>`: the editor with the default kit, as a form field.
 *
 * Put a `<textarea>` inside: it is the field until the element starts (and
 * for good if JavaScript does not load), and it gives the name, the initial
 * value and `required`. Its text is never run as HTML while the page loads.
 *
 * ```html
 * <writeon-editor label="Article text">
 *   <textarea name="body">&lt;p&gt;Hello&lt;/p&gt;</textarea>
 * </writeon-editor>
 * ```
 *
 * The submitted value is HTML (or JSON with `format="json"`). Until the
 * user changes the text, the form submits the original value unchanged.
 * Always validate or sanitize it on the server.
 */
export class WriteonEditor extends Base {
  /** Takes part in forms like a built-in field (ElementInternals). */
  static formAssociated: boolean = true
  /** Attributes that update a running editor. */
  static observedAttributes: string[] = ['readonly', 'required']

  readonly #internals: ElementInternals | null =
    typeof this.attachInternals === 'function' ? this.attachInternals() : null
  #editor: Editor | null = null
  #toolbar: KitToolbar | null = null
  #advanced: { destroy(): void } | null = null
  #root: HTMLElement | null = null
  #initial = ''
  #initialDoc: DocJSON | null = null
  #dirty = false
  #disabled = false
  #focusValue = ''
  #pendingDestroy = false
  #labels: HTMLElement[] = []
  #textarea: HTMLTextAreaElement | null = null
  // Basic plus the advanced node types, so tables, images and task lists in
  // stored HTML survive even when the advanced UI is off.
  readonly #extensions: Extension[] = [...basic(), advancedSchema()]

  /** Upload function for images when `advanced` is on. `upload-url` sets a simple one. */
  upload: UploadFn | undefined

  /** The editor, once the element is connected. Use it for commands and state. */
  get editor(): Editor | null {
    return this.#editor
  }

  /** `html` (default) or `json`: what `value` and the form use. */
  get format(): WriteonFormat {
    return this.getAttribute('format') === 'json' ? 'json' : 'html'
  }

  /** The current value: HTML, or JSON text with `format="json"`. */
  get value(): string {
    if (!this.#editor || !this.#dirty) return this.#initial
    return this.#serialize(this.#editor)
  }

  /** Replace the content; a `json` element takes JSON text. */
  set value(value: string) {
    if (!this.#editor) {
      this.#initial = value
      return
    }
    this.#editor.setContent(this.#parse(value))
    this.#dirty = true
    this.#sync()
  }

  /** The form field name, from `name` or the textarea's. */
  get name(): string | null {
    return this.getAttribute('name')
  }

  /** Read-only and left out of the form, like `disabled` on a textarea. Reflects the attribute. */
  get disabled(): boolean {
    return this.hasAttribute('disabled')
  }

  /** Sets or removes the `disabled` attribute. */
  set disabled(value: boolean) {
    this.toggleAttribute('disabled', Boolean(value))
  }

  /** Not editable, but still sent with the form. Reflects the `readonly` attribute. */
  get readOnly(): boolean {
    return this.hasAttribute('readonly')
  }

  /** Sets or removes the `readonly` attribute. */
  set readOnly(value: boolean) {
    this.toggleAttribute('readonly', Boolean(value))
  }

  /** An empty editor blocks the submit. Reflects the attribute. */
  get required(): boolean {
    return this.hasAttribute('required')
  }

  /** Sets or removes the `required` attribute. */
  set required(value: boolean) {
    this.toggleAttribute('required', Boolean(value))
  }

  /** The `<label>` elements of the field, as on a built-in field. */
  get labels(): NodeList {
    return this.#internals?.labels ?? document.createDocumentFragment().childNodes
  }

  /** The form the element belongs to. */
  get form(): HTMLFormElement | null {
    return this.#internals?.form ?? null
  }

  /** Validity, as on a built-in field (`valueMissing` for an empty `required` editor). */
  get validity(): ValidityState | undefined {
    return this.#internals?.validity
  }

  /** The message shown when the field is invalid. */
  get validationMessage(): string {
    return this.#internals?.validationMessage ?? ''
  }

  /** Whether the field takes part in form validation. */
  get willValidate(): boolean {
    return this.#internals?.willValidate ?? false
  }

  /** Whether the field is valid; fires `invalid` when not. */
  checkValidity(): boolean {
    return this.#internals?.checkValidity() ?? true
  }

  /** Like `checkValidity()`, and shows the message to the user. */
  reportValidity(): boolean {
    return this.#internals?.reportValidity() ?? true
  }

  /** Focus the editable area. */
  override focus(): void {
    this.#editor?.focus()
  }

  /** @internal Starts the editor; a move within the page keeps it. */
  connectedCallback(): void {
    // Moved within the page: keep the editor (and its undo history).
    this.#pendingDestroy = false
    if (this.#editor) return
    this.#start()
  }

  /** @internal Destroys the editor once the element has left the page. */
  disconnectedCallback(): void {
    // A move disconnects and reconnects in the same task; only tear down
    // if the element is still out of the document afterwards.
    this.#pendingDestroy = true
    queueMicrotask(() => {
      if (this.#pendingDestroy && !this.isConnected) this.#stop()
    })
  }

  /** @internal `readonly` and `required` changes. */
  attributeChangedCallback(): void {
    if (!this.#editor) return
    this.#editor.setEditable(this.#editable())
    this.#validate()
  }

  /** @internal Form reset: back to the original value. */
  formResetCallback(): void {
    if (!this.#editor || !this.#initialDoc) return
    this.#editor.setContent(this.#initialDoc)
    this.#dirty = false
    this.#sync()
  }

  /** @internal A disabled element or fieldset: read-only and left out of the form. */
  formDisabledCallback(disabled: boolean): void {
    this.#disabled = disabled
    this.#editor?.setEditable(this.#editable())
  }

  /** @internal The browser restores the value (back/forward, autofill). */
  formStateRestoreCallback(state: unknown): void {
    if (typeof state !== 'string' || !this.#editor || state === this.#initial) return
    this.value = state
  }

  // --- internals ----------------------------------------------------------

  #start(): void {
    const textarea = this.querySelector<HTMLTextAreaElement>(':scope > textarea')
    if (this.hasAttribute('value')) {
      // Easy to write by analogy with <input value>; it would be lost silently.
      console.warn(
        '[writeon] <writeon-editor> ignores the value attribute. Put the HTML, escaped, in a <textarea> inside it, or set the value property from JavaScript.',
      )
    }
    const initial = textarea ? textarea.value : this.#initial

    // Read the value and the name first: if either fails, the textarea stays
    // the field, so nothing is lost when the form is submitted.
    const tookId = !this.id && !!textarea?.id
    if (tookId && textarea) this.id = textarea.id // so <label for> names this element
    let content: DocJSON
    let label: EditorLabel
    try {
      content = this.#parse(initial)
      label = this.#label()
    } catch (error) {
      if (tookId) this.removeAttribute('id')
      console.error('[writeon] <writeon-editor> did not start; the textarea stays.', error)
      this.dispatchEvent(new CustomEvent('writeon-error', { bubbles: true, detail: { error } }))
      return
    }

    // The textarea stays, hidden and out of the form, and keeps the current
    // value as its text: a copy of the page (Turbo's cache, a clone) then
    // starts with the right content instead of an empty editor.
    if (textarea && !textarea.hasAttribute('data-writeon-fallback')) {
      if (!this.hasAttribute('name') && textarea.name) this.setAttribute('name', textarea.name)
      if (!this.hasAttribute('required') && textarea.required) this.setAttribute('required', '')
      if (textarea.disabled) this.setAttribute('disabled', '')
      if (tookId) textarea.removeAttribute('id')
      textarea.removeAttribute('name')
      textarea.required = false
      textarea.disabled = true
      textarea.setAttribute('data-writeon-fallback', '')
    }
    if (textarea) textarea.hidden = true
    this.#textarea = textarea
    // A copied element brings the old editor's markup along: drop it.
    for (const old of this.querySelectorAll(':scope > .writeon-root')) old.remove()
    this.#initial = initial
    this.#initialDoc = content

    const locale = this.#locale()
    const root = document.createElement('div')
    root.className = 'writeon-root'
    const toolbarHost = document.createElement('div')
    const element = document.createElement('div')
    element.className = 'writeon-content'
    root.append(toolbarHost, element)
    this.append(root)
    this.#root = root

    const editor = createEditor({
      element,
      extensions: this.#extensions,
      content,
      label,
      ...(this.hasAttribute('placeholder')
        ? { placeholder: this.getAttribute('placeholder') ?? '' }
        : {}),
      editable: this.#editable(),
      onChange: () => {
        this.#dirty = true
        this.#sync()
        this.dispatchEvent(new Event('input', { bubbles: true }))
      },
      onFocus: () => {
        this.#focusValue = this.value
      },
      onBlur: () => {
        if (this.value !== this.#focusValue)
          this.dispatchEvent(new Event('change', { bubbles: true }))
      },
    })
    this.#editor = editor
    const idPrefix = `writeon-${++counter}`
    if (this.getAttribute('toolbar') !== 'none') {
      this.#toolbar = mountToolbar(toolbarHost, editor, {
        messages: locales[locale] ?? {},
        idPrefix,
      })
    }
    if (this.hasAttribute('advanced')) void this.#startAdvanced(root, editor, locale, idPrefix)
    this.#sync()
  }

  async #startAdvanced(root: HTMLElement, editor: Editor, locale: string, idPrefix: string) {
    const url = this.getAttribute('upload-url')
    if (!this.upload && url) {
      const { fetchUploader } = await import('@writeon/advanced')
      this.upload = fetchUploader({ url })
    }
    const { mountAdvanced } = await import('@writeon/kit/advanced')
    if (this.#editor !== editor) return // stopped meanwhile
    this.#advanced = mountAdvanced(root, editor, {
      messages: locales[locale] ?? {},
      ...(this.upload ? { upload: this.upload } : {}),
      idPrefix: `${idPrefix}-adv`,
    })
  }

  #stop(): void {
    this.#advanced?.destroy()
    this.#toolbar?.destroy()
    this.#editor?.destroy()
    this.#root?.remove()
    for (const label of this.#labels) label.removeEventListener('click', this.#onLabelClick)
    this.#advanced = this.#toolbar = this.#editor = this.#root = this.#textarea = null
    this.#labels = []
  }

  #parse(value: string): DocJSON {
    const extensions = this.#extensions
    if (this.format === 'json') {
      if (value.trim() === '') return { type: 'doc', schemaVersion: SCHEMA_VERSION, content: [] }
      return JSON.parse(value) as DocJSON
    }
    return fromHTML(value, { extensions })
  }

  #serialize(editor: Editor): string {
    if (editor.isEmpty) return ''
    const doc = editor.getJSON()
    return this.format === 'json'
      ? JSON.stringify(doc)
      : toHTML(doc, { extensions: this.#extensions })
  }

  #sync(): void {
    const value = this.value
    this.#internals?.setFormValue(value, value)
    if (this.#textarea) this.#textarea.defaultValue = value
    this.#validate()
  }

  #validate(): void {
    const internals = this.#internals
    const editor = this.#editor
    if (!internals || !editor) return
    if (this.hasAttribute('required') && editor.isEmpty) {
      const message = valueMissing[this.#locale()] ?? valueMissing.en ?? ''
      internals.setValidity({ valueMissing: true }, message, editor.pm.view?.dom as HTMLElement)
    } else {
      internals.setValidity({})
    }
  }

  #editable(): boolean {
    return !this.#disabled && !this.hasAttribute('readonly')
  }

  #locale(): string {
    const lang = this.getAttribute('locale') ?? this.closest('[lang]')?.getAttribute('lang') ?? 'en'
    const short = lang.toLowerCase().split('-')[0] ?? 'en'
    return short in valueMissing ? short : 'en'
  }

  #onLabelClick = (event: Event): void => {
    event.preventDefault()
    this.#editor?.focus()
  }

  #label(): EditorLabel {
    const text = this.getAttribute('label')
    if (text) return text
    const labels = [...(this.#internals?.labels ?? [])] as HTMLElement[]
    const first = labels[0]
    if (first) {
      if (!first.id) first.id = `writeon-label-${++counter}`
      for (const label of labels) label.addEventListener('click', this.#onLabelClick)
      this.#labels = labels
      return { labelledBy: first.id }
    }
    throw new Error(
      '[writeon] <writeon-editor> needs an accessible name: add label="…", or a <label for="…"> ' +
        'that points at the id of the element (or of its textarea).',
    )
  }
}
