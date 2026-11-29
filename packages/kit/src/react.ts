/**
 * React components for the default kit: `<Toolbar>` and `<Advanced>`.
 *
 * @packageDocumentation
 * @module @mfsv-rte/kit/react
 */

import type { Editor } from '@mfsv-rte/core'
import { createElement, type ReactElement, useEffect, useRef } from 'react'
import type { KitAdvanced, KitAdvancedOptions } from './advanced'
import { type KitToolbarOptions, mountToolbar } from './toolbar'

/** Props of `<Toolbar>`: the editor plus `KitToolbarOptions`. */
export interface ToolbarProps extends KitToolbarOptions {
  /** The editor to control. A different editor remounts the toolbar. */
  editor: Editor
}

/**
 * The default kit toolbar for React. Options are read once, on mount.
 *
 * @example
 * ```tsx
 * import '@mfsv-rte/kit/style.css'
 * import { Toolbar } from '@mfsv-rte/kit/react'
 *
 * <div className="rte-root">
 *   <Toolbar editor={editor} messages={uz} />
 *   <EditorContent editor={editor} className="rte-content" />
 * </div>
 * ```
 */
export function Toolbar({ editor, ...options }: ToolbarProps): ReactElement {
  const ref = useRef<HTMLDivElement>(null)
  // Options are read once, on mount (documented), so only the editor is a dependency.
  useEffect(() => {
    if (!ref.current) return
    const toolbar = mountToolbar(ref.current, editor, options)
    return () => toolbar.destroy()
  }, [editor])
  return createElement('div', { ref, className: 'rte-kit-host' })
}

/** Props of `<Advanced>`: the editor plus `KitAdvancedOptions`. */
export interface AdvancedProps extends KitAdvancedOptions {
  /** The editor to control. A different editor remounts the advanced UI. */
  editor: Editor
}

/**
 * The default kit's advanced UI for React: image dialog and uploads, table
 * actions, the `/` menu, `@` mentions and the selection bubble. Its code is
 * loaded on demand, after mount. Put it inside `.rte-root`, next to
 * `<Toolbar />`. Options are read once, on mount.
 *
 * @example
 * ```tsx
 * <div className="rte-root">
 *   <Toolbar editor={editor} messages={uz} />
 *   <EditorContent editor={editor} className="rte-content" />
 *   <Advanced editor={editor} messages={uz} upload={fetchUploader({ url: '/api/upload' })} />
 * </div>
 * ```
 */
export function Advanced({ editor, ...options }: AdvancedProps): ReactElement {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    let mounted: KitAdvanced | undefined
    let cancelled = false
    import('./advanced').then(({ mountAdvanced }) => {
      if (!cancelled && ref.current) mounted = mountAdvanced(ref.current, editor, options)
    })
    return () => {
      cancelled = true
      mounted?.destroy()
    }
  }, [editor])
  return createElement('div', { ref, className: 'rte-kit-advanced' })
}
