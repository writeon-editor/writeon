import type { Editor } from '@mfsv-rte/core'
import {
  setHeading,
  setLink,
  toggleBold,
  toggleBulletList,
} from '@mfsv-rte/core/commands'

export function examples(editor: Editor) {
  // Commands are factories: call them, then run the result.
  editor.run(toggleBold())

  // can() asks without changing anything.
  // Use it to disable buttons.
  const canList = editor.can(toggleBulletList())

  // Several commands, one undo step.
  // Nothing is applied if one of them fails.
  editor.transaction((tx) => {
    tx.run(setHeading(2))
    tx.run(setLink({ href: 'https://example.com' }))
  })

  // What is active at the selection.
  const inHeading = editor.isActive('heading', { level: 2 })

  // A snapshot for your UI; subscribe() says when it changed.
  const off = editor.subscribe(() => {
    const { marks, canUndo, block } = editor.getSnapshot()
    console.log([...marks], canUndo, block.type)
  })

  return { canList, inHeading, off }
}
