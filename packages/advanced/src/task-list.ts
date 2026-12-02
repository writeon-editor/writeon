import type { Command } from '@writeon/core'
import { defineExtension, type Extension } from '@writeon/core/extension'
import { InputRule } from 'prosemirror-inputrules'
import { Fragment, type Node as PMNode, type ResolvedPos } from 'prosemirror-model'
import { liftListItem, sinkListItem, splitListItem, wrapInList } from 'prosemirror-schema-list'
import { type EditorState, Plugin, TextSelection } from 'prosemirror-state'
import type { EditorView, NodeView } from 'prosemirror-view'

function findParent(
  $pos: ResolvedPos,
  predicate: (node: PMNode) => boolean,
): { node: PMNode; pos: number } | null {
  for (let depth = $pos.depth; depth > 0; depth--) {
    const node = $pos.node(depth)
    if (predicate(node)) return { node, pos: $pos.before(depth) }
  }
  return null
}

const isList = (node: PMNode): boolean =>
  ['bulletList', 'orderedList', 'taskList'].includes(node.type.name)

/**
 * Task list on/off. Inside a bullet or numbered list it converts that list
 * (keeping the items); inside a task list it lifts the item out. Requires
 * `advancedSchema()`.
 */
export function toggleTaskList(): Command {
  return (state, dispatch, view) => {
    const { taskList, taskItem } = state.schema.nodes
    if (!taskList || !taskItem) return false
    const list = findParent(state.selection.$from, isList)
    if (list?.node.type === taskList) return liftListItem(taskItem)(state, dispatch)
    if (list) {
      // Same structure, different types: positions stay the same.
      const items: PMNode[] = []
      list.node.forEach((item) => {
        items.push(taskItem.create({ checked: false }, item.content))
      })
      const converted = taskList.createChecked(null, Fragment.from(items))
      if (dispatch) {
        const { from, to } = state.selection
        const tr = state.tr.replaceWith(list.pos, list.pos + list.node.nodeSize, converted)
        tr.setSelection(TextSelection.create(tr.doc, from, to))
        dispatch(tr.scrollIntoView())
      }
      return true
    }
    return wrapInList(taskList)(state, dispatch, view)
  }
}

/** Check or uncheck the task item at the selection (or at `pos`). Requires `advancedSchema()`. */
export function toggleTaskChecked(pos?: number): Command {
  return (state, dispatch) => {
    const item =
      pos === undefined
        ? findParent(state.selection.$from, (node) => node.type.name === 'taskItem')
        : taskItemAt(state, pos)
    if (!item) return false
    dispatch?.(
      state.tr.setNodeMarkup(item.pos, undefined, {
        ...item.node.attrs,
        checked: !item.node.attrs.checked,
      }),
    )
    return true
  }
}

function taskItemAt(state: EditorState, pos: number): { node: PMNode; pos: number } | null {
  const node = state.doc.nodeAt(pos)
  return node?.type.name === 'taskItem' ? { node, pos } : null
}

let idCounter = 0

/** The checkbox, interactive now that the behaviour is loaded. */
class TaskItemView implements NodeView {
  dom: HTMLLIElement
  contentDOM: HTMLDivElement
  private checkbox: HTMLInputElement

  constructor(
    private node: PMNode,
    private view: EditorView,
    private getPos: () => number | undefined,
  ) {
    const doc = view.dom.ownerDocument
    this.dom = doc.createElement('li')
    this.dom.setAttribute('data-type', 'taskItem')
    this.checkbox = doc.createElement('input')
    this.checkbox.type = 'checkbox'
    this.checkbox.contentEditable = 'false'
    this.contentDOM = doc.createElement('div')
    // The item's text is the checkbox's accessible name.
    this.contentDOM.id = `writeon-task-${++idCounter}`
    this.checkbox.setAttribute('aria-labelledby', this.contentDOM.id)
    this.checkbox.addEventListener('mousedown', (event) => event.preventDefault())
    this.checkbox.addEventListener('change', () => {
      const pos = this.getPos()
      if (pos === undefined) return
      toggleTaskChecked(pos)(this.view.state, this.view.dispatch)
    })
    this.dom.append(this.checkbox, this.contentDOM)
    this.render()
  }

  private render(): void {
    const checked = this.node.attrs.checked === true
    this.dom.setAttribute('data-checked', String(checked))
    this.checkbox.checked = checked
    this.checkbox.disabled = !this.view.editable
  }

  update(node: PMNode): boolean {
    if (node.type !== this.node.type) return false
    this.node = node
    this.render()
    return true
  }

  stopEvent(event: Event): boolean {
    return event.target === this.checkbox
  }

  ignoreMutation(mutation: { target: Node }): boolean {
    return !this.contentDOM.contains(mutation.target)
  }
}

/**
 * Task list behaviour: `[ ] ` or `[x] ` starts one, Enter adds an item,
 * Tab / Shift-Tab nest, `Mod-Enter` checks the current item, `Mod-Shift-9`
 * toggles the list. Checkboxes become clickable and are labelled by their
 * item's text.
 */
export const taskList: () => Extension = /* @__PURE__ */ defineExtension(() => ({
  name: 'taskList',
  requires: ['advancedSchema'],
  // Before basic's keymaps: Mod-Enter here means "check" / "leave the block", not a line break.
  priority: 110,
  keymap: ({ schema }) => {
    const item = schema.nodes.taskItem
    if (!item) return {}
    return {
      Enter: splitListItem(item, { checked: false }),
      Tab: sinkListItem(item),
      'Shift-Tab': liftListItem(item),
      'Mod-Enter': toggleTaskChecked(),
      'Mod-Shift-9': toggleTaskList(),
    }
  },
  inputRules: ({ schema }) => {
    const { taskList: list, taskItem: item } = schema.nodes
    if (!list || !item) return []
    return [
      new InputRule(/^\s*\[( |x|X)?\]\s$/, (state, match, start, end) => {
        const $start = state.doc.resolve(start)
        if ($start.parent.type.name !== 'paragraph' || $start.depth < 1) return null
        // Not inside another list: Tab nests task items instead.
        if (findParent($start, isList)) return null
        const checked = (match[1] ?? '').toLowerCase() === 'x'
        const tr = state.tr.delete(start, end)
        const from = tr.mapping.map($start.before())
        const to = from + tr.doc.nodeAt(from)!.nodeSize
        tr.wrap(tr.doc.resolve(from + 1).blockRange(tr.doc.resolve(to - 1))!, [
          { type: list },
          { type: item, attrs: { checked } },
        ])
        return tr
      }),
    ]
  },
  plugins: () => [
    new Plugin({
      props: {
        nodeViews: {
          taskItem: (node, view, getPos) => new TaskItemView(node, view, getPos),
        },
      },
    }),
  ],
}))
