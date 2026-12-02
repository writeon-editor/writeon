import { redoDepth, undoDepth } from 'prosemirror-history'
import type { Node as PMNode, Schema } from 'prosemirror-model'
import { EditorState, Plugin, Selection, type Transaction } from 'prosemirror-state'
import { Decoration, DecorationSet, EditorView } from 'prosemirror-view'
import { docFromJSON } from './doc'
import { collectPlugins, resolveExtensions } from './extension'
import { SCHEMA_VERSION } from './migrate'
import type {
  Command,
  DocJSON,
  Editor,
  EditorExtendSource,
  EditorLabel,
  EditorOptions,
  EditorSnapshot,
  Extension,
  TransactionScope,
} from './types'

/**
 * Create an editor.
 *
 * @example
 * ```ts
 * const editor = createEditor({
 *   element: document.querySelector('#editor'),
 *   extensions: basic(),
 *   content: savedDoc,
 *   label: 'Article text',
 *   onChange: debounce((editor) => save(editor.getJSON()), 500),
 * })
 * ```
 */
export function createEditor(options: EditorOptions): Editor {
  const label = validateLabel(options.label)
  const { schema, plugins } = resolveExtensions(options.extensions)

  let editable = options.editable ?? true
  let focused = false
  let destroyed = false
  let view: EditorView | null = null
  const ownPlugins = options.placeholder ? [placeholderPlugin(options.placeholder)] : []
  const extensions: Extension[] = [...options.extensions]
  let state = EditorState.create({
    schema,
    doc: parseContent(schema, options.content),
    plugins: [...plugins, ...ownPlugins],
  })

  // --- subscription -------------------------------------------------------

  let version = 0
  let snapshot: EditorSnapshot | null = null
  const listeners = new Set<() => void>()
  let notifyQueued = false

  const changed = (): void => {
    version++
    snapshot = null
    if (notifyQueued || listeners.size === 0) return
    notifyQueued = true
    queueMicrotask(() => {
      notifyQueued = false
      for (const listener of [...listeners]) listener()
    })
  }

  // --- state updates ------------------------------------------------------

  const dispatch = (tr: Transaction): void => {
    if (destroyed) return
    state = state.apply(tr)
    view?.updateState(state)
    changed()
    if (tr.docChanged) options.onChange?.(editor)
  }

  const assertAlive = (): void => {
    if (destroyed) throw new Error('[writeon] This editor was destroyed and can no longer be used.')
  }

  // --- view ---------------------------------------------------------------

  const attributes = (): Record<string, string> => {
    const attrs: Record<string, string> = {
      role: 'textbox',
      'aria-multiline': 'true',
      translate: 'no',
    }
    if (typeof label === 'string') attrs['aria-label'] = label
    else attrs['aria-labelledby'] = label.labelledBy
    if (!editable) attrs['aria-readonly'] = 'true'
    if (options.placeholder) attrs['aria-placeholder'] = options.placeholder
    return attrs
  }

  const setFocused = (value: boolean): void => {
    if (focused === value) return
    focused = value
    changed()
    if (value) options.onFocus?.(editor)
    else options.onBlur?.(editor)
  }

  const mount = (element: HTMLElement): void => {
    assertAlive()
    if (view) throw new Error('[writeon] Editor is already mounted. Call unmount() first.')
    view = new EditorView(
      { mount: element },
      {
        state,
        dispatchTransaction: dispatch,
        editable: () => editable,
        attributes,
        handleDOMEvents: {
          focus: () => {
            setFocused(true)
            return false
          },
          blur: () => {
            setFocused(false)
            return false
          },
        },
      },
    )
  }

  const unmount = (): void => {
    if (!view) return
    view.destroy()
    view = null
    setFocused(false)
  }

  // --- commands -----------------------------------------------------------

  const run = (command: Command): boolean => {
    assertAlive()
    return checkResult('editor.run()', command(state, dispatch, view ?? undefined))
  }

  const can = (command: Command): boolean => {
    assertAlive()
    return checkResult('editor.can()', command(state, undefined, view ?? undefined))
  }

  const transaction = (fn: (tx: TransactionScope) => void): boolean => {
    assertAlive()
    let draft = state
    const steps: Transaction[] = []
    let failed = false
    fn({
      run(command) {
        if (failed) return false
        const ok = checkResult(
          'tx.run()',
          command(draft, (tr) => {
            steps.push(tr)
            draft = draft.apply(tr)
          }),
        )
        if (!ok) failed = true
        return ok
      },
    })
    if (failed || steps.length === 0) return false

    // Replay every step onto one transaction so the group is a single undo step.
    const tr = state.tr
    for (const step of steps) {
      for (const s of step.steps) tr.step(s)
    }
    tr.setSelection(Selection.fromJSON(tr.doc, draft.selection.toJSON()))
    if (draft.storedMarks) tr.setStoredMarks(draft.storedMarks)
    dispatch(tr)
    return true
  }

  // --- reading state ------------------------------------------------------

  const getSnapshot = (): EditorSnapshot => {
    if (snapshot) return snapshot
    const { selection } = state
    // A whole-document (or node) selection has no text block at its head;
    // report the nearest one so toolbars still show the current block type.
    const block = selection.$head.parent.isTextblock
      ? selection.$head.parent
      : Selection.near(selection.$head, -1).$head.parent
    snapshot = Object.freeze({
      version,
      selection: Object.freeze({
        from: selection.from,
        to: selection.to,
        empty: selection.empty,
      }),
      marks: activeMarks(state),
      block: Object.freeze({ type: block.type.name, attrs: Object.freeze({ ...block.attrs }) }),
      canUndo: undoDepth(state) > 0,
      canRedo: redoDepth(state) > 0,
      focused,
      editable,
      empty: isDocEmpty(state.doc),
    })
    return snapshot
  }

  const isActive = (name: string, attrs?: Record<string, unknown>): boolean => {
    assertAlive()
    const markType = schema.marks[name]
    if (markType) {
      const { from, to, empty, $from } = state.selection
      if (empty) {
        const marks = state.storedMarks ?? $from.marks()
        return marks.some((m) => m.type === markType && attrsMatch(m.attrs, attrs))
      }
      let found = false
      state.doc.nodesBetween(from, to, (node) => {
        if (!found && node.marks.some((m) => m.type === markType && attrsMatch(m.attrs, attrs))) {
          found = true
        }
        return !found
      })
      return found
    }
    const nodeType = schema.nodes[name]
    if (!nodeType) return false
    const { $from } = state.selection
    for (let depth = $from.depth; depth >= 0; depth--) {
      const node = $from.node(depth)
      if (node.type === nodeType && attrsMatch(node.attrs, attrs)) return true
    }
    return false
  }

  // --- editor object ------------------------------------------------------

  const editor: Editor = {
    run,
    can,
    transaction,
    isActive,
    getSnapshot,
    subscribe(listener) {
      assertAlive()
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    getJSON() {
      assertAlive()
      const json = state.doc.toJSON() as { content?: DocJSON['content'] }
      return { type: 'doc', schemaVersion: SCHEMA_VERSION, content: json.content ?? [] }
    },
    setContent(doc, setOptions) {
      assertAlive()
      const next = parseContent(schema, doc)
      const tr = state.tr.replaceWith(0, state.doc.content.size, next.content)
      if (!setOptions?.addToHistory) tr.setMeta('addToHistory', false)
      dispatch(tr)
    },
    get isEmpty() {
      return isDocEmpty(state.doc)
    },
    get isDestroyed() {
      return destroyed
    },
    focus(position) {
      assertAlive()
      if (!view) return
      if (position) {
        const sel = position === 'start' ? Selection.atStart(state.doc) : Selection.atEnd(state.doc)
        dispatch(state.tr.setSelection(sel))
      }
      view.focus()
    },
    blur() {
      assertAlive()
      if (view && view.dom instanceof HTMLElement) view.dom.blur()
    },
    setEditable(value) {
      assertAlive()
      if (editable === value) return
      editable = value
      view?.setProps({})
      changed()
    },
    enable(source) {
      if (!warnedEnable) {
        warnedEnable = true
        console.warn(
          '[writeon] editor.enable() is renamed to editor.extend(). enable() is removed in 1.0.',
        )
      }
      return editor.extend(source)
    },
    async extend(source) {
      assertAlive()
      const added = await loadExtensions(source)
      if (destroyed) return
      const names = new Set(extensions.map((ext) => ext.name))
      const fresh = added.filter((ext) => !names.has(ext.name))
      if (fresh.length === 0) return
      for (const ext of fresh) {
        const spec = ext.spec
        if (spec.nodes || spec.marks) {
          throw new Error(
            `[writeon] Extension "${ext.name}" defines nodes or marks, which cannot be added to a running editor. ` +
              'Pass its schema extension to createEditor() and add only the behaviour with editor.extend().',
          )
        }
        const missing = (spec.requires ?? []).filter(
          (name) => !names.has(name) && !fresh.some((other) => other.name === name),
        )
        if (missing.length > 0) {
          throw new Error(
            `[writeon] Extension "${ext.name}" requires ${missing.map((n) => `"${n}"`).join(', ')}, which is not added. ` +
              'Add it to createEditor({ extensions }) (an editor cannot gain nodes or marks later), e.g. advancedSchema() from @writeon/advanced/schema for advanced().',
          )
        }
      }
      extensions.push(...fresh)
      // Plugins already present keep their instances and state (undo history, selection).
      state = state.reconfigure({ plugins: [...collectPlugins(extensions, schema), ...ownPlugins] })
      view?.updateState(state)
      changed()
    },
    mount,
    unmount,
    destroy() {
      if (destroyed) return
      unmount()
      listeners.clear()
      destroyed = true
    },
    get pm() {
      return { view, state, schema }
    },
  }

  if (options.element) mount(options.element)
  return editor
}

// --- helpers --------------------------------------------------------------

let warnedEnable = false

async function loadExtensions(source: EditorExtendSource): Promise<readonly Extension[]> {
  const loaded = typeof source === 'function' ? await source() : source
  return 'default' in loaded ? (loaded as { default: readonly Extension[] }).default : loaded
}

function validateLabel(label: EditorLabel | undefined): EditorLabel {
  const ok =
    (typeof label === 'string' && label.trim() !== '') ||
    (typeof label === 'object' && label !== null && label.labelledBy.trim() !== '')
  if (!ok) {
    throw new TypeError(
      '[writeon] `label` is required: pass a string (aria-label) or { labelledBy: "element-id" }. ' +
        'Screen reader users need it to know what the editor is for.',
    )
  }
  return label as EditorLabel
}

function parseContent(schema: Schema, content: DocJSON | null | undefined): PMNode {
  if (content == null) return schema.topNodeType.createAndFill() as PMNode
  if (typeof content !== 'object' || content.type !== 'doc' || !Array.isArray(content.content)) {
    throw new TypeError(
      '[writeon] `content` must be a DocJSON object ({ type: "doc", schemaVersion, content: [...] }). ' +
        'Convert HTML or Markdown first with fromHTML() / fromMarkdown().',
    )
  }
  return docFromJSON(schema, content)
}

/**
 * Commands are factories (`toggleBold()`); passing the factory itself is the
 * most common mistake, and would otherwise do nothing without a word.
 */
function checkResult(method: string, result: unknown): boolean {
  if (typeof result === 'function') {
    throw new TypeError(
      `[writeon] ${method} got a command factory instead of a command. Commands are factories: ` +
        'call them first, as in editor.run(toggleBold()) or editor.run(setHeading(2)), not editor.run(toggleBold).',
    )
  }
  return result as boolean
}

function isDocEmpty(doc: PMNode): boolean {
  const first = doc.firstChild
  return doc.childCount === 1 && !!first && first.isTextblock && first.content.size === 0
}

function activeMarks(state: EditorState): ReadonlySet<string> {
  const names = new Set<string>()
  const { from, to, empty, $from } = state.selection
  if (empty) {
    for (const m of state.storedMarks ?? $from.marks()) names.add(m.type.name)
  } else {
    state.doc.nodesBetween(from, to, (node) => {
      for (const m of node.marks) names.add(m.type.name)
    })
  }
  return names
}

function attrsMatch(actual: Record<string, unknown>, expected?: Record<string, unknown>): boolean {
  if (!expected) return true
  return Object.keys(expected).every((key) => actual[key] === expected[key])
}

/** Marks the empty document with data attributes so kits can render the placeholder. */
function placeholderPlugin(text: string): Plugin {
  return new Plugin({
    props: {
      decorations(state) {
        const first = state.doc.firstChild
        if (!first || !isDocEmpty(state.doc)) return null
        return DecorationSet.create(state.doc, [
          Decoration.node(0, first.nodeSize, { 'data-empty': '', 'data-placeholder': text }),
        ])
      },
    },
  })
}
