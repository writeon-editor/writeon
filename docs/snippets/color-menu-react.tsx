import {
  activeTextColor,
  setTextColor,
  textColors,
} from '@writeon/advanced/formatting'
import type { Editor } from '@writeon/core'
import { useEditorState, useMenu } from '@writeon/react'
import type { MenuItem } from '@writeon/ui'

// The palette comes from textColor() in the editor's extensions,
// so the menu and the documents always agree.
function colorItems(editor: Editor): MenuItem[] {
  return [
    {
      id: 'default',
      label: 'Default',
      command: () => setTextColor(null),
      isActive: (e) => activeTextColor(e) === null,
    },
    ...textColors(editor).map((color) => ({
      id: color.id,
      label: color.label,
      command: () => setTextColor(color.id),
      isActive: (e: Editor) => activeTextColor(e) === color.id,
    })),
  ]
}

export function ColorMenu({ editor }: { editor: Editor }) {
  // Items are read once: build them from the editor you pass.
  const menu = useMenu(editor, {
    items: colorItems(editor),
    label: 'Text color',
  })
  // Re-renders when the colour at the selection changes.
  const current = useEditorState(editor, () => activeTextColor(editor))
  const swatch = textColors(editor).find(
    (color) => color.id === current,
  )?.value

  return (
    <div className="relative">
      <button {...menu.getTriggerProps()} className="rounded px-2">
        A{' '}
        <span
          style={{ background: swatch ?? 'transparent' }}
          className="inline-block size-3"
        />
      </button>
      {menu.open && (
        <div
          {...menu.getMenuProps()}
          className="absolute rounded border bg-white shadow"
        >
          {menu.items.map((item) => (
            <div
              key={item.id}
              {...menu.getItemProps(item.id)}
              className="px-3 py-1 aria-checked:font-semibold"
            >
              {item.label}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
