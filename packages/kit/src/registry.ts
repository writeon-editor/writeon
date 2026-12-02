import type { Editor } from '@writeon/core'
import type { Toolbar, Tooltip } from '@writeon/ui'

/** One button or menu added to a kit toolbar by an extension. */
export interface ToolbarSlot {
  id: string
  /** Tooltip text. */
  tip: string
  /** The `.writeon-item` wrapper; the tooltip is placed inside it. */
  wrap: HTMLElement
}

/** What a kit toolbar offers to code that adds buttons to it (`@writeon/kit/advanced`). */
export interface ToolbarHost {
  readonly editor: Editor
  readonly doc: Document
  readonly toolbar: Toolbar
  readonly tooltip: Tooltip
  readonly prefix: string
  /** Append a group of items after a separator. `render` runs with every toolbar render. Returns a remover. */
  addGroup(slots: readonly ToolbarSlot[], render: () => void): () => void
  /** Render the toolbar again (after a controller of the extension changed). */
  render(): void
}

export type ToolbarExtension = (host: ToolbarHost) => () => void

interface HostRecord {
  host: ToolbarHost
  cleanups: Map<ToolbarExtension, () => void>
}

// Shared by the toolbar and the advanced entry (one chunk in the build).
const hosts = new WeakMap<Editor, Set<HostRecord>>()
const extensions = new WeakMap<Editor, Set<ToolbarExtension>>()

function get<T>(map: WeakMap<Editor, Set<T>>, editor: Editor): Set<T> {
  let set = map.get(editor)
  if (!set) {
    set = new Set()
    map.set(editor, set)
  }
  return set
}

/** Called by every mounted kit toolbar. Applies the extensions already added for its editor. */
export function registerHost(host: ToolbarHost): () => void {
  const record: HostRecord = { host, cleanups: new Map() }
  get(hosts, host.editor).add(record)
  for (const ext of get(extensions, host.editor)) record.cleanups.set(ext, ext(host))
  return () => {
    get(hosts, host.editor).delete(record)
    for (const cleanup of record.cleanups.values()) cleanup()
    record.cleanups.clear()
  }
}

/** Add buttons to every kit toolbar of `editor`, now and mounted later. Returns a remover. */
export function extendToolbars(editor: Editor, ext: ToolbarExtension): () => void {
  get(extensions, editor).add(ext)
  for (const record of get(hosts, editor)) record.cleanups.set(ext, ext(record.host))
  return () => {
    get(extensions, editor).delete(ext)
    for (const record of get(hosts, editor)) {
      record.cleanups.get(ext)?.()
      record.cleanups.delete(ext)
    }
  }
}
