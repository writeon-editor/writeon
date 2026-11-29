import type { Editor } from '@mfsv-rte/core'
import {
  mergeProps,
  useImageDialog,
  useLinkPopover,
  useMenu,
  useToolbar,
  useTooltip,
} from '@mfsv-rte/react'
import { displayShortcut } from '@mfsv-rte/ui'
import uz from '@mfsv-rte/ui/locales/uz'
import { pickImageFile, tableMenuItems } from 'example-shared/advanced'
import {
  blockTypeItems,
  blockTypePreview,
  dialogClass,
  icons,
  toolbarItems,
  tooltipClass,
} from 'example-shared/toolbar'
import { Fragment, type ReactNode } from 'react'

const button =
  'inline-flex h-8 min-w-8 items-center justify-center rounded-md px-2 text-sm font-medium text-zinc-700 dark:text-zinc-300 ' +
  'hover:bg-zinc-100 dark:hover:bg-zinc-800 focus-visible:outline-2 focus-visible:outline-indigo-500 ' +
  'aria-pressed:bg-indigo-50 dark:aria-pressed:bg-indigo-500/20 aria-pressed:text-indigo-700 dark:aria-pressed:text-indigo-300 disabled:opacity-40 disabled:hover:bg-transparent'
const separator = 'mx-1 h-5 w-px bg-zinc-200 dark:bg-zinc-700'

export function Toolbar({ editor, canUpload }: { editor: Editor; canUpload: boolean }) {
  // title: false — our tooltip replaces the browser's, so only one shows.
  const toolbar = useToolbar(editor, { items: toolbarItems, messages: uz, title: false })
  const link = useLinkPopover(editor, { messages: uz, title: false })
  const tooltip = useTooltip()
  const tip = (id: string, label: string, shortcut?: string): ReactNode =>
    tooltip.activeId === id && (
      <span {...tooltip.getTooltipProps(id)} className={tooltipClass}>
        {label}
        {shortcut && <kbd className="ml-1.5 font-sans opacity-60">{displayShortcut(shortcut)}</kbd>}
      </span>
    )
  const blockType = useMenu(editor, { items: blockTypeItems, label: uz.blockType })
  const image = useImageDialog(editor, { messages: uz })
  const tableMenu = useMenu(editor, { items: tableMenuItems, label: 'Jadval' })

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
                    {...mergeProps(
                      toolbar.getCustomItemProps('blockType', blockType.getTriggerProps()),
                      tooltip.getTriggerProps('blockType'),
                    )}
                    className={`${button} w-44 justify-between gap-2`}
                  >
                    <span className="truncate">{blockType.selected?.label ?? uz.blockType}</span>
                    <span aria-hidden>▾</span>
                  </button>
                  {!blockType.open && tip('blockType', uz.blockType)}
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
            <span className="relative inline-flex">
              <button
                {...mergeProps(toolbar.getItemProps(item.id), tooltip.getTriggerProps(item.id))}
                className={button}
              >
                {icons[item.id]}
              </button>
              {tip(item.id, item.label, item.shortcut)}
            </span>
          </Fragment>
        ))}
        <span aria-hidden className={separator} />
        <span className="relative inline-flex">
          <button
            {...mergeProps(
              toolbar.getCustomItemProps('link', link.getTriggerProps()),
              tooltip.getTriggerProps('link'),
            )}
            className={button}
          >
            🔗
          </button>
          {!link.open && tip('link', uz.link, 'Mod-k')}
        </span>
        <span className="relative inline-flex">
          <button
            {...mergeProps(
              toolbar.getCustomItemProps('image', image.getTriggerProps()),
              tooltip.getTriggerProps('image'),
            )}
            className={button}
          >
            🖼
          </button>
          {!image.open && tip('image', image.imageSelected ? uz.imageEdit : uz.image)}
        </span>
        <div className="relative">
          <button
            {...mergeProps(
              toolbar.getCustomItemProps('table', tableMenu.getTriggerProps()),
              tooltip.getTriggerProps('table'),
            )}
            className={button}
          >
            ▦
          </button>
          {!tableMenu.open && tip('table', 'Jadval')}
          {tableMenu.open && (
            <div
              {...tableMenu.getMenuProps()}
              className="absolute right-0 top-full z-10 mt-1 w-60 rounded-lg border border-zinc-200 bg-white p-1 shadow-lg outline-none dark:border-zinc-700 dark:bg-zinc-900"
            >
              {tableMenu.items.map((option) => (
                <div
                  key={option.id}
                  {...tableMenu.getItemProps(option.id)}
                  className="cursor-pointer rounded-md px-2 py-1.5 text-sm outline-none hover:bg-zinc-100 focus:bg-indigo-50 focus:text-indigo-700 aria-disabled:cursor-default aria-disabled:opacity-40 dark:hover:bg-zinc-800 dark:focus:bg-indigo-500/20 dark:focus:text-indigo-300"
                >
                  {option.label}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {image.open && (
        <div className={dialogClass.layer}>
          <div {...image.getBackdropProps()} className={dialogClass.backdrop} />
          <div {...image.getDialogProps()} className={dialogClass.panel}>
            <h2 {...image.getTitleProps()} className={dialogClass.title}>
              {image.mode === 'edit' ? uz.imageEdit : uz.image}
            </h2>
            <form {...image.getFormProps()} className={dialogClass.form}>
              <label className={dialogClass.label}>
                {uz.imageUrl}
                <input {...image.getSrcInputProps()} className={dialogClass.input} />
              </label>
              <label className={dialogClass.label}>
                {uz.imageAlt}
                <input {...image.getAltInputProps()} className={dialogClass.input} />
                <span {...image.getAltHintProps()} className={dialogClass.hint}>
                  {uz.imageAltHint}
                </span>
              </label>
              <label className={dialogClass.check}>
                <input {...image.getDecorativeProps()} className="size-4 accent-indigo-600" />
                {uz.imageDecorative}
              </label>
              <p {...image.getErrorProps()} className={dialogClass.error}>
                {image.error}
              </p>
              <div className={dialogClass.actions}>
                {canUpload && image.mode === 'insert' && (
                  <button
                    type="button"
                    className={`${dialogClass.secondary} mr-auto`}
                    onClick={() => {
                      image.close()
                      pickImageFile(editor)
                    }}
                  >
                    Kompyuterdan yuklash
                  </button>
                )}
                <button {...image.getCancelProps()} className={dialogClass.secondary}>
                  {uz.cancel}
                </button>
                <button type="submit" className={dialogClass.primary}>
                  {image.mode === 'edit' ? uz.imageSave : uz.imageInsert}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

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
