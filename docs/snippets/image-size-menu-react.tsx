import { activeImageScale, resizeImage } from '@writeon/advanced'
import type { Editor } from '@writeon/core'
import { useEditorState, useMenu } from '@writeon/react'
import type { MenuItem } from '@writeon/ui'

const SIZES = [
  { scale: 1, label: 'Original size' },
  { scale: 0.75, label: '75%' },
  { scale: 0.5, label: '50%' },
  { scale: 0.25, label: '25%' },
]

const sizeItems: MenuItem[] = SIZES.map(({ scale, label }) => ({
  id: String(scale),
  label,
  command: () => resizeImage(scale),
  // The checked choice is the current size; none after a free drag.
  isActive: (editor) => activeImageScale(editor) === scale,
}))

export function ImageSizeMenu({ editor }: { editor: Editor }) {
  const menu = useMenu(editor, {
    items: sizeItems,
    label: 'Image size',
  })
  // Shown while an image is selected (and loaded: its natural size
  // is known).
  const canResize = useEditorState(editor, () =>
    editor.can(resizeImage(1)),
  )
  if (!canResize) return null

  return (
    <div className="relative">
      <button {...menu.getTriggerProps()} className="rounded px-2">
        Size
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
