import type { Editor } from '@mfsv-rte/core'
import { useToolbar } from '@mfsv-rte/react'
import { basicToolbarItems } from '@mfsv-rte/ui'

const items = basicToolbarItems({ exclude: ['underline'] })

export function MyToolbar({ editor }: { editor: Editor }) {
  const toolbar = useToolbar(editor, { items })
  return (
    <div {...toolbar.getRootProps()} className="flex gap-1">
      {toolbar.items.map((item) => (
        <button
          key={item.id}
          {...toolbar.getItemProps(item.id)}
          className="rounded px-2 aria-pressed:bg-indigo-100"
        >
          {item.label}
        </button>
      ))}
    </div>
  )
}
