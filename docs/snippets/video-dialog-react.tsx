import type { Editor } from '@writeon/core'
import { useVideoDialog } from '@writeon/react'
import { formatMessage } from '@writeon/ui'
import uz from '@writeon/ui/locales/uz'

export function VideoButton({ editor }: { editor: Editor }) {
  const dialog = useVideoDialog(editor, { messages: uz })
  return (
    <>
      {/* "Video", or "Edit video" while a video is selected */}
      <button {...dialog.getTriggerProps()} className="my-icon-button">
        🎬
      </button>
      {dialog.open && (
        <>
          <div {...dialog.getBackdropProps()} className="my-backdrop" />
          <div {...dialog.getDialogProps()} className="my-dialog">
            <h2 {...dialog.getTitleProps()}>
              {dialog.mode === 'edit' ? uz.videoEdit : uz.video}
            </h2>
            <form {...dialog.getFormProps()}>
              <label>
                {uz.videoUrl}
                <input {...dialog.getUrlInputProps()} />
              </label>
              <p {...dialog.getUrlHintProps()}>
                {formatMessage(uz.videoUrlHint, {
                  providers: dialog.providers.join(', '),
                })}
              </p>
              <label>
                {uz.videoTitle}
                <input {...dialog.getTitleInputProps()} />
              </label>
              <p {...dialog.getTitleHintProps()}>{uz.videoTitleHint}</p>
              <p {...dialog.getErrorProps()}>{dialog.error}</p>
              <button {...dialog.getCancelProps()}>{uz.cancel}</button>
              <button type="submit">
                {dialog.mode === 'edit' ? uz.videoSave : uz.videoInsert}
              </button>
            </form>
          </div>
        </>
      )}
    </>
  )
}
