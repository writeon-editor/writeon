import type { Editor } from '@mfsv-rte/core'
import { useBubbleMenu, useToolbar } from '@mfsv-rte/react'
import uz from '@mfsv-rte/ui/locales/uz'
import { bubbleClass, bubbleItems, placeBubble } from 'example-shared/bubble'
import { icons } from 'example-shared/toolbar'
import { useEffect, useRef } from 'react'

const button =
  'inline-flex h-8 min-w-8 items-center justify-center rounded-md px-2 text-sm font-medium text-zinc-700 dark:text-zinc-300 ' +
  'hover:bg-zinc-100 dark:hover:bg-zinc-800 focus-visible:outline-2 focus-visible:outline-indigo-500 ' +
  'aria-pressed:bg-indigo-50 dark:aria-pressed:bg-indigo-500/20 aria-pressed:text-indigo-700 dark:aria-pressed:text-indigo-300'

/** Formatting next to the selection. Keyboard: Alt+F10 to enter, Escape to leave. */
export function Bubble({ editor }: { editor: Editor }) {
  const bubble = useBubbleMenu(editor)
  const toolbar = useToolbar(editor, { items: bubbleItems, messages: uz, label: 'Tanlangan matn' })
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!bubble.open || !ref.current) return
    return placeBubble(bubble.reference, ref.current)
  }, [bubble.open, bubble.reference])

  if (!bubble.open) return null
  return (
    <div ref={ref} {...bubble.getBubbleProps()} className={bubbleClass.panel}>
      <div {...toolbar.getRootProps()} className={bubbleClass.toolbar}>
        {toolbar.items.map((item) => (
          <button key={item.id} {...toolbar.getItemProps(item.id)} className={button}>
            {icons[item.id]}
          </button>
        ))}
      </div>
    </div>
  )
}
