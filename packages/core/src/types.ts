import type { InputRule } from 'prosemirror-inputrules'
import type { MarkSpec, NodeSpec, Schema } from 'prosemirror-model'
import type { EditorState, Plugin, Transaction } from 'prosemirror-state'
import type { EditorView } from 'prosemirror-view'

/** A mark in the JSON document format. */
export interface MarkJSON {
  type: string
  attrs?: Record<string, unknown>
}

/** A node in the JSON document format. */
export interface NodeJSON {
  type: string
  attrs?: Record<string, unknown>
  content?: NodeJSON[]
  text?: string
  marks?: MarkJSON[]
}

/** The canonical, lossless document format. Store this in your database. */
export interface DocJSON {
  type: 'doc'
  schemaVersion: number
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
export type EditorLabel = string | { labelledBy: string }

export interface EditorOptions {
  /** Element to mount into. Omit to create the editor first and call `mount()` later. */
  element?: HTMLElement
  /** Extensions that make up the editor, usually a preset such as `basic()`. */
  extensions: Extension[]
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
  onFocus?: (editor: Editor) => void
  onBlur?: (editor: Editor) => void
}

/** Immutable view of the editor state for rendering UI. */
export interface EditorSnapshot {
  /** Increases on every state change. */
  readonly version: number
  readonly selection: { readonly from: number; readonly to: number; readonly empty: boolean }
  /** Marks active at the selection, e.g. `'bold'`. */
  readonly marks: ReadonlySet<string>
  /** The text block that holds the selection head. */
  readonly block: { readonly type: string; readonly attrs: Readonly<Record<string, unknown>> }
  readonly canUndo: boolean
  readonly canRedo: boolean
  readonly focused: boolean
  readonly editable: boolean
  readonly empty: boolean
}

/** Handle passed to `editor.transaction()`; every command joins one undo step. */
export interface TransactionScope {
  run(command: Command): boolean
}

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
  getSnapshot(): EditorSnapshot
  /** Listen for state changes. Calls are batched per microtask. Returns an unsubscribe function. */
  subscribe(listener: () => void): () => void

  getJSON(): DocJSON
  /** Replace the document. Not added to undo history unless `addToHistory` is `true`. */
  setContent(doc: DocJSON, options?: { addToHistory?: boolean }): void
  readonly isEmpty: boolean

  focus(position?: 'start' | 'end'): void
  blur(): void
  setEditable(editable: boolean): void

  /** Attach to a DOM element. Document and history are kept across mount/unmount. */
  /**
   * Add behaviour (commands' keymaps, input rules, plugins) from more
   * extensions to the running editor, typically loaded on demand. The
   * document, undo history and selection are kept. Their nodes and marks
   * must already be in the schema: pass the schema extension (e.g.
   * `advancedSchema()`) to `createEditor()`. Extensions already added are skipped.
   *
   * @example
   * ```ts
   * await editor.enable(() => import('@mfsv-rte/advanced'))
   * ```
   */
  enable(source: EditorEnableSource): Promise<void>
  mount(element: HTMLElement): void
  unmount(): void
  /** Release everything. The editor cannot be used afterwards. */
  destroy(): void

  /**
   * Direct access to ProseMirror. **Not a stable API**: it may change in any minor release.
   */
  readonly pm: {
    readonly view: EditorView | null
    readonly state: EditorState
    readonly schema: Schema
  }
}

/** Context passed to extension hooks once the schema exists. */
export interface ExtensionContext {
  readonly schema: Schema
}

/** Extensions to enable, or a loader for them (a module whose default export is the list works too). */
export type EditorEnableSource =
  | readonly Extension[]
  | (() => Promise<readonly Extension[] | { default: readonly Extension[] }>)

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
  keymap?: (ctx: ExtensionContext) => Record<string, Command>
  inputRules?: (ctx: ExtensionContext) => InputRule[]
  plugins?: (ctx: ExtensionContext) => Plugin[]
}

/** Opaque extension value produced by a `defineExtension()` factory. */
export interface Extension {
  readonly name: string
  /** @internal Use `defineExtension()` instead of building this by hand. */
  readonly spec: ExtensionSpec
}
