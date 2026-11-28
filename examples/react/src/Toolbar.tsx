import type { Editor } from '@mfsv-rte/core'
import { useLinkPopover, useMenu, useToolbar } from '@mfsv-rte/react'
import uz from '@mfsv-rte/ui/locales/uz'
import { blockTypeItems, blockTypePreview, icons, toolbarItems } from 'example-shared/toolbar'
import { Fragment } from 'react'

const button =
  'inline-flex h-8 min-w-8 items-center justify-center rounded-md px-2 text-sm font-medium text-zinc-700 dark:text-zinc-300 ' +
  'hover:bg-zinc-100 dark:hover:bg-zinc-800 focus-visible:outline-2 focus-visible:outline-indigo-500 ' +
  'aria-pressed:bg-indigo-50 dark:aria-pressed:bg-indigo-500/20 aria-pressed:text-indigo-700 dark:aria-pressed:text-indigo-300 disabled:opacity-40 disabled:hover:bg-transparent'
const separator = 'mx-1 h-5 w-px bg-zinc-200 dark:bg-zinc-700'

export function Toolbar({ editor }: { editor: Editor }) {
  const toolbar = useToolbar(editor, { items: toolbarItems, messages: uz })
  const link = useLinkPopover(editor, { messages: uz })
  const blockType = useMenu(editor, { items: blockTypeItems, label: uz.blockType })

  return (
    <div className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-950/40">
      <div {...toolbar.getRootProps()} className="flex flex-wrap items-center gap-1 px-2 py-1.5">
        {toolbar.items.map((item, i) => (
          <Fragment key={item.id}>
            {i > 0 && item.group !== toolbar.items[i - 1]?.group && (
              <span aria-hidden className={separator} />
            )}
            {item.id === 'bold' && (
              <>
                <div className="relative">
                  <button
                    {...toolbar.getCustomItemProps('blockType', blockType.getTriggerProps())}
                    className={`${button} w-44 justify-between gap-2`}
                  >
                    <span className="truncate">{blockType.selected?.label ?? uz.blockType}</span>
                    <span aria-hidden>▾</span>
                  </button>
                  {blockType.open && (
                    <div
                      {...blockType.getMenuProps()}
                      className="absolute left-0 top-full z-10 mt-1 w-56 rounded-lg border border-zinc-200 bg-white p-1 shadow-lg outline-none dark:border-zinc-700 dark:bg-zinc-900"
                    >
                      {blockType.items.map((option) => (
                        <div
                          key={option.id}
                          {...blockType.getItemProps(option.id)}
                          className={`flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 outline-none hover:bg-zinc-100 focus:bg-indigo-50 focus:text-indigo-700 aria-disabled:cursor-default aria-disabled:opacity-40 dark:hover:bg-zinc-800 dark:focus:bg-indigo-500/20 dark:focus:text-indigo-300 ${blockTypePreview[option.id]}`}
                        >
                          <span aria-hidden className="w-4 text-indigo-600 dark:text-indigo-400">
                            {blockType.selected?.id === option.id ? '✓' : ''}
                          </span>
                          {option.label}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                <span aria-hidden className={separator} />
              </>
            )}
            <button {...toolbar.getItemProps(item.id)} className={button}>
              {icons[item.id]}
            </button>
          </Fragment>
        ))}
        <span aria-hidden className={separator} />
        <button {...toolbar.getCustomItemProps('link', link.getTriggerProps())} className={button}>
          🔗
        </button>
      </div>

      {link.open && (
        <form
          {...link.getFormProps()}
          className="flex flex-wrap items-center gap-2 border-t border-zinc-200 dark:border-zinc-800 px-3 py-2"
        >
          <input
            {...link.getInputProps()}
            className="h-8 min-w-64 flex-1 rounded-md border border-zinc-300 dark:border-zinc-700 dark:bg-zinc-950 px-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100 dark:focus:ring-indigo-500/30"
          />
          <button
            type="submit"
            className="h-8 rounded-md bg-indigo-600 px-3 text-sm font-medium text-white hover:bg-indigo-500"
          >
            {uz.linkApply}
          </button>
          <button
            {...link.getRemoveProps()}
            className="h-8 rounded-md px-3 text-sm text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800"
          >
            {uz.linkRemove}
          </button>
          <p {...link.getErrorProps()} className="w-full text-sm text-red-600 dark:text-red-400">
            {link.error}
          </p>
        </form>
      )}
    </div>
  )
}
