import { imageUpload, presignedUploader } from '@mfsv-rte/advanced'
import type { Editor } from '@mfsv-rte/core'

// Your backend checks the type and size, signs a PUT for one object key and
// returns where it can be loaded from afterwards.
async function signUpload(file: File, signal: AbortSignal) {
  const response = await fetch('/api/images/sign', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ type: file.type, size: file.size }),
    signal,
  })
  if (!response.ok) throw new Error('Could not sign the upload')
  return (await response.json()) as { uploadUrl: string; publicUrl: string }
}

export async function enableUploads(editor: Editor): Promise<void> {
  await editor.enable([
    imageUpload({
      upload: presignedUploader({ getTarget: signUpload }),
      maxSize: 5 * 1024 * 1024,
      onError: (error) => console.warn(error.code, error.file.name),
    }),
  ])
}
