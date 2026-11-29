import type { Editor } from '@mfsv-rte/core'
import { type UseSuggestionMenuResult, useSuggestionMenu } from '@mfsv-rte/react'
import uz from '@mfsv-rte/ui/locales/uz'
import { placeFloating } from 'example-shared/bubble'
import { mentionItems, slashItems, suggestionClass } from 'example-shared/suggestions'
import { useEffect, useRef } from 'react'

function SuggestionList({ menu }: { menu: UseSuggestionMenuResult }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!menu.open || !ref.current) return
    return placeFloating(menu.reference, ref.current, 'bottom-start')
  }, [menu.open, menu.reference])

  return (
    <>
      {/* Always rendered: a live region must exist before it announces. */}
      <div {...menu.getStatusProps()} className="sr-only">
        {menu.status}
      </div>
      {menu.open && (
        <div ref={ref} {...menu.getListboxProps()} className={suggestionClass.list}>
          {menu.items.map((item) => (
            <div key={item.id} {...menu.getOptionProps(item.id)} className={suggestionClass.option}>
              <span>{item.label}</span>
              {item.description && (
                <span className={suggestionClass.description}>{item.description}</span>
              )}
            </div>
          ))}
        </div>
      )}
    </>
  )
}

/** "/" opens commands, "@" opens people (needs advanced mode). */
export function Suggestions({ editor }: { editor: Editor }) {
  const slash = useSuggestionMenu(editor, {
    char: '/',
    label: 'Buyruqlar',
    items: slashItems,
    messages: uz,
  })
  const mention = useSuggestionMenu(editor, {
    char: '@',
    label: 'Odamlar',
    items: mentionItems,
    messages: uz,
  })
  return (
    <>
      <SuggestionList menu={slash} />
      <SuggestionList menu={mention} />
    </>
  )
}
