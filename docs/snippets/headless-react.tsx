import type { Editor } from '@mfsv-rte/core'
import { useToolbar } from '@mfsv-rte/react'
import { basicToolbarItems } from '@mfsv-rte/ui'

// All the basic buttons, without underline.
const items = basicToolbarItems({ exclude: ['underline'] })

export function MyToolbar({ editor }: { editor: Editor }) {
  const toolbar = useToolbar(editor, { items })

  // The prop getters bring the ARIA and keyboard support;
  // the classes are yours (Tailwind here).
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
