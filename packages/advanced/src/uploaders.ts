import type { UploadContext, UploadFn, UploadResult } from './image'

interface SendOptions {
  method: string
  url: string
  body: Document | XMLHttpRequestBodyInit
  headers?: Record<string, string> | undefined
  withCredentials?: boolean | undefined
}

// XMLHttpRequest, not fetch: fetch cannot report upload progress.
function send(options: SendOptions, context: UploadContext): Promise<XMLHttpRequest> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open(options.method, options.url)
    xhr.withCredentials = options.withCredentials === true
    for (const [name, value] of Object.entries(options.headers ?? {}))
      xhr.setRequestHeader(name, value)
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) context.onProgress(event.loaded / event.total)
    }
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) resolve(xhr)
      else reject(new Error(`[mfsv-rte] Upload failed with HTTP ${xhr.status}.`))
    }
    xhr.onerror = () => reject(new Error('[mfsv-rte] Upload failed: network error.'))
    xhr.onabort = () => reject(new DOMException('Upload aborted', 'AbortError'))
    if (context.signal.aborted) {
      reject(new DOMException('Upload aborted', 'AbortError'))
      return
    }
    context.signal.addEventListener('abort', () => xhr.abort(), { once: true })
    xhr.send(options.body)
  })
}

/** Options for `fetchUploader()`. */
export interface FetchUploaderOptions {
  /** Endpoint that receives a multipart POST. */
  url: string
  /** Form field name for the file. Default "file". */
  field?: string
  /** Extra headers, e.g. a CSRF token. */
  headers?: Record<string, string>
  /** Send cookies to another origin. Default false. */
  withCredentials?: boolean
  /** Read the URL from the JSON response. Default: `json.url`. */
  parse?: (json: unknown) => UploadResult
}

/**
 * Upload as `multipart/form-data` POST and read the stored file's URL from
 * the JSON response (`{ "url": "…" }` by default). Reports progress.
 *
 * @example
 * ```ts
 * imageUpload({ upload: fetchUploader({ url: '/api/images', headers: { 'X-CSRF-Token': token } }) })
 * ```
 */
export function fetchUploader(options: FetchUploaderOptions): UploadFn {
  return async (file, context) => {
    const form = new FormData()
    form.append(options.field ?? 'file', file, file.name)
    const xhr = await send(
      {
        method: 'POST',
        url: options.url,
        body: form,
        headers: options.headers,
        withCredentials: options.withCredentials,
      },
      context,
    )
    const json: unknown = JSON.parse(xhr.responseText)
    if (options.parse) return options.parse(json)
    const url = (json as { url?: unknown } | null)?.url
    if (typeof url !== 'string') throw new Error('[mfsv-rte] Upload response has no "url" string.')
    return url
  }
}

/** Upload target returned by `PresignedUploaderOptions.getTarget`. */
export interface PresignedTarget {
  /** Where to send the file (e.g. an S3 presigned URL). */
  uploadUrl: string
  /** Where the stored file can be loaded from afterwards. */
  publicUrl: string
  /** Default "PUT". */
  method?: 'PUT' | 'POST'
  /** Headers the signature requires (e.g. Content-Type). */
  headers?: Record<string, string>
}

/** Options for `presignedUploader()`. */
export interface PresignedUploaderOptions {
  /** Ask your backend for a signed target for this file. */
  getTarget: (file: File, signal: AbortSignal) => Promise<PresignedTarget>
}

/**
 * Upload straight to object storage (S3, R2, GCS…) with a presigned URL
 * from your backend, then use the returned public URL. Reports progress.
 *
 * @example
 * ```ts
 * imageUpload({
 *   upload: presignedUploader({
 *     getTarget: (file) => api.post('/images/sign', { type: file.type, size: file.size }),
 *   }),
 * })
 * ```
 */
export function presignedUploader(options: PresignedUploaderOptions): UploadFn {
  return async (file, context) => {
    const target = await options.getTarget(file, context.signal)
    await send(
      {
        method: target.method ?? 'PUT',
        url: target.uploadUrl,
        body: file,
        headers: target.headers ?? { 'Content-Type': file.type },
      },
      context,
    )
    return target.publicUrl
  }
}
