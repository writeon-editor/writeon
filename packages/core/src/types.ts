import type { InputRule } from 'prosemirror-inputrules'
import type { MarkSpec, NodeSpec, Schema } from 'prosemirror-model'
import type { EditorState, Plugin, Transaction } from 'prosemirror-state'
import type { EditorView } from 'prosemirror-view'

/** A mark in the JSON document format. */
export interface MarkJSON {
  /** Mark type name, e.g. `'bold'` or `'link'`. */
  type: string
  /** Mark attributes, e.g. `href` for a link. Omitted when the mark has none. */
  attrs?: Record<string, unknown>
}

/** A node in the JSON document format. */
export interface NodeJSON {
  /** Node type name, e.g. `'paragraph'` or `'text'`. */
  type: string
  /** Node attributes, e.g. `level` for a heading. */
  attrs?: Record<string, unknown>
  /** Child nodes. Omitted for leaf nodes and empty blocks. */
  content?: NodeJSON[]
  /** The text of a `text` node. */
  text?: string
  /** Marks applied to a `text` node. */
  marks?: MarkJSON[]
}

/** The canonical, lossless document format. Store this in your database. */
export interface DocJSON {
  /** Always `'doc'`. */
  type: 'doc'
  /** Version of the document format, used by `migrateDoc()` to upgrade older documents. */
  schemaVersion: number
  /** Top-level block nodes. */
  content: NodeJSON[]
}

/**
 * A ProseMirror command. Command factories such as `toggleBold()` return one;
 * pass it to `editor.run()` or `editor.can()`.
 */
export type Command = (
  state: EditorState,
  dispatch?: (tr: Transaction) => void,
  view?: EditorView,
) => boolean

/** How the editable area is named for assistive technology. Required. */
export type EditorLabel =
  | string
  | {
      /** Id of the element that labels the editor (`aria-labelledby`). */
      labelledBy: string
    }

/** Options for `createEditor()`. */
export interface EditorOptions {
  /** Element to mount into. Omit to create the editor first and call `mount()` later. */
  element?: HTMLElement
  /** Extensions that make up the editor, usually a preset such as `basic()`. */
  extensions: readonly Extension[]
  /** Initial document. Omit for an empty document. */
  content?: DocJSON | null
  /** Accessible name: an `aria-label` string or the id of a labelling element. */
  label: EditorLabel
  /** Whether the user can edit. Defaults to `true`. */
  editable?: boolean
  /** Text shown (and announced) while the document is empty. */
  placeholder?: string
  /** Called after every change to the document. */
  onChange?: (editor: Editor) => void
  /** Called when the editable area gains focus. */
  onFocus?: (editor: Editor) => void
  /** Called when the editable area loses focus, also when it is unmounted while focused. */
  onBlur?: (editor: Editor) => void
}

/** Immutable view of the editor state for rendering UI. */
export interface EditorSnapshot {
  /** Increases on every state change. */
  readonly version: number
  /** The current selection as document positions. */
  readonly selection: {
    /** Start position of the selection. */
    readonly from: number
    /** End position of the selection. */
    readonly to: number
    /** Whether the selection is a collapsed cursor. */
    readonly empty: boolean
  }
  /** Marks active at the selection, e.g. `'bold'`. */
  readonly marks: ReadonlySet<string>
  /** The text block that holds the selection head. */
  readonly block: {
    /** Node type name, e.g. `'paragraph'` or `'heading'`. */
    readonly type: string
    /** Node attributes, e.g. `level` for a heading. */
    readonly attrs: Readonly<Record<string, unknown>>
  }
  /** Whether there is a step to undo. */
  readonly canUndo: boolean
  /** Whether there is a step to redo. */
  readonly canRedo: boolean
  /** Whether the editable area has focus. */
  readonly focused: boolean
  /** Whether the user can edit. */
  readonly editable: boolean
  /** Whether the document is a single empty text block. */
  readonly empty: boolean
}

/** Handle passed to `editor.transaction()`; every command joins one undo step. */
export interface TransactionScope {
  /** Run a command inside the transaction. Returns `false` when it does not apply; later calls then do nothing. */
  run(command: Command): boolean
}

/** An editor instance, created by `createEditor()`. */
export interface Editor {
  /** Run a command. Returns `false` when it does not apply. */
  run(command: Command): boolean
  /** Check whether a command applies, without running it. */
  can(command: Command): boolean
  /**
   * Run several commands as one undo step. If any command returns `false`,
   * nothing is applied and the result is `false`.
   */
  transaction(fn: (tx: TransactionScope) => void): boolean

  /** Whether a mark or node (optionally with matching attrs) is active at the selection. */
  isActive(name: string, attrs?: Record<string, unknown>): boolean
  /** Current state for rendering UI. Returns the same frozen object until the state changes. */
  getSnapshot(): EditorSnapshot
  /** Listen for state changes. Calls are batched per microtask. Returns an unsubscribe function. */
  subscribe(listener: () => void): () => void

  /** The document in the JSON format, stamped with the current `schemaVersion`. */
  getJSON(): DocJSON
  /**
   * The document as plain text, e.g. to count words or characters. Blocks are
   * separated by `blockSeparator` (default a blank line, `"\n\n"`), a line
   * break is `"\n"`, and a mention is `"@"` and its label. Images and other
   * nodes without text add nothing.
   *
   * @example
   * ```ts
   * const words = editor.getText().split(/\s+/).filter(Boolean).length
   * ```
   */
  getText(options?: { blockSeparator?: string }): string
  /** Replace the document. Not added to undo history unless `addToHistory` is `true`. */
  setContent(doc: DocJSON, options?: { addToHistory?: boolean }): void
  /** Whether the document is a single empty text block. */
  readonly isEmpty: boolean
  /**
   * Whether `destroy()` was called. UI that defers work (a timer, a
   * microtask) checks it before reading the editor again.
   */
  readonly isDestroyed: boolean

  /** Focus the editable area, optionally moving the cursor to the start or end. Does nothing when not mounted. */
  focus(position?: 'start' | 'end'): void
  /** Remove focus from the editable area. */
  blur(): void
  /** Switch between editable and read-only. */
  setEditable(editable: boolean): void

  /**
   * Add behaviour (commands' keymaps, input rules, plugins) from more
   * extensions to the running editor, typically loaded on demand. The
   * document, undo history and selection are kept. Their nodes and marks
   * must already be in the schema: pass the schema extension (e.g.
   * `advancedSchema()`) to `createEditor()`. Extensions already added are skipped.
   *
   * @example
   * ```ts
   * await editor.extend(() => import('@writeon/advanced'))
   * ```
   */
  extend(source: EditorExtendSource): Promise<void>
  /**
   * Attach to a DOM element. Document and history are kept across mount/unmount.
   * Throws if already mounted.
   */
  mount(element: HTMLElement): void
  /** Detach from the DOM. Does nothing when not mounted. */
  unmount(): void
  /** Release everything. The editor cannot be used afterwards. */
  destroy(): void

  /**
   * Direct access to ProseMirror. **Not a stable API**: it may change in any minor release.
   */
  readonly pm: {
    /** The view, or `null` while not mounted. */
    readonly view: EditorView | null
    /** The current state. */
    readonly state: EditorState
    /** The schema built from the extensions. */
    readonly schema: Schema
  }
}

/** Context passed to extension hooks once the schema exists. */
export interface ExtensionContext {
  /** The editor's schema. */
  readonly schema: Schema
}

/** Extensions to add, or a loader for them (a module whose default export is the list works too). */
export type EditorExtendSource =
  | readonly Extension[]
  | (() => Promise<
      | readonly Extension[]
      | {
          /** The extensions, as the default export of a loaded module. */
          default: readonly Extension[]
        }
    >)

/** What an extension contributes. Returned by the factory given to `defineExtension()`. */
export interface ExtensionSpec {
  /** Unique name. Two extensions with the same name are an error. */
  name: string
  /** Names of extensions that must also be present. */
  requires?: string[]
  /** Higher runs first for keymaps and plugins. Defaults to 100. */
  priority?: number
  /** Node types added to the schema, in order. */
  nodes?: Record<string, NodeSpec>
  /** Mark types added to the schema, in order. */
  marks?: Record<string, MarkSpec>
  /** Key bindings, e.g. `{ 'Mod-b': toggleBold() }`. */
  keymap?: (ctx: ExtensionContext) => Record<string, Command>
  /** Input rules that turn typed text into formatting, e.g. `# ` into a heading. */
  inputRules?: (ctx: ExtensionContext) => InputRule[]
  /** Extra ProseMirror plugins. */
  plugins?: (ctx: ExtensionContext) => Plugin[]
  /**
   * Attributes added to node types defined by other extensions, such as text
   * alignment on paragraphs and headings. Node types that are not in the
   * schema are skipped.
   */
  attributes?: NodeAttribute[]
}

/** An attribute an extension adds to other extensions' node types. */
export interface NodeAttribute {
  /** Node type names, e.g. `['paragraph', 'heading']`. */
  types: readonly string[]
  /** Attribute name, e.g. `'align'`. */
  name: string
  /** Value when the attribute is not set. */
  default: unknown
  /** Whether a value is allowed. A document with any other value does not fit the schema. */
  validate?: (value: unknown) => boolean
  /** Read the value from a pasted or parsed element; `undefined` means the default. */
  parse: (element: HTMLElement) => unknown
  /** DOM attributes for a value (a `style` is appended to the node's own), or null for none. */
  render: (value: unknown) => Readonly<Record<string, string>> | null
}

/** Opaque extension value produced by a `defineExtension()` factory. */
export interface Extension {
  /** The extension's unique name. */
  readonly name: string
  /** @internal Use `defineExtension()` instead of building this by hand. */
  readonly spec: ExtensionSpec
}

/** A heading level, `1` (`<h1>`) to `6` (`<h6>`). */
export type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6
