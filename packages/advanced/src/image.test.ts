// @vitest-environment jsdom
import { createEditor, type DocJSON, type Editor, type NodeJSON } from '@writeon/core'
import { basic } from '@writeon/core/presets'
import { NodeSelection } from 'prosemirror-state'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  advancedSchema,
  fetchUploader,
  type ImageUploadError,
  type ImageUploadOptions,
  imageUpload,
  insertImage,
  isAllowedImageSrc,
  presignedUploader,
  type UploadContext,
  updateImage,
  uploadImages,
} from './index'

const editors: Editor[] = []
afterEach(() => {
  for (const e of editors.splice(0)) e.destroy()
  document.body.innerHTML = ''
  vi.unstubAllGlobals()
})

const p = (text?: string): NodeJSON =>
  text ? { type: 'paragraph', content: [{ type: 'text', text }] } : { type: 'paragraph' }
const docOf = (...content: NodeJSON[]): DocJSON => ({ type: 'doc', schemaVersion: 1, content })
const img = (attrs: Record<string, unknown>): NodeJSON => ({
  type: 'image',
  attrs: { alt: null, title: null, width: null, height: null, ...attrs },
})

function setup(upload?: Partial<ImageUploadOptions>, content = docOf(p('ab'))): Editor {
  const element = document.createElement('div')
  document.body.append(element)
  const editor = createEditor({
    extensions: [
      ...basic(),
      advancedSchema(),
      ...(upload ? [imageUpload({ upload: async () => 'https://cdn.uz/x.png', ...upload })] : []),
    ],
    content,
    label: 'Text',
    element,
  })
  editors.push(editor)
  return editor
}

const png = (name = 'a.png', size = 10): File =>
  new File([new Uint8Array(size)], name, { type: 'image/png' })

function paste(editor: Editor, files: File[], html = ''): boolean {
  const event = new Event('paste', { bubbles: true, cancelable: true })
  Object.defineProperty(event, 'clipboardData', {
    value: {
      files,
      types: ['Files'],
      getData: (type: string) => (type === 'text/html' ? html : ''),
    },
  })
  editor.pm.view?.dom.dispatchEvent(event)
  return event.defaultPrevented
}

const tick = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0))

describe('image sources', () => {
  it.each([
    ['https://cdn.uz/a.png', true],
    ['/uploads/a.png', true],
    ['javascript:alert(1)', false],
    ['java\tscript:alert(1)', false],
    ['data:image/png;base64,iVBORw0KGgo=', false],
    ['data:image/svg+xml;base64,PHN2Zz4=', false],
    ['mailto:a@b.uz', false],
  ])('%s → %s', (src, ok) => expect(isAllowedImageSrc(src)).toBe(ok))

  it('allows raster data URLs only when enabled, never SVG', () => {
    expect(isAllowedImageSrc('data:image/png;base64,iVBORw0KGgo=', { dataUrls: true })).toBe(true)
    expect(isAllowedImageSrc('data:image/svg+xml;base64,PHN2Zz4=', { dataUrls: true })).toBe(false)
    expect(isAllowedImageSrc('data:text/html;base64,PHA+', { dataUrls: true })).toBe(false)
  })

  it('refuses unsafe documents when loading', () => {
    expect(() => setup(undefined, docOf(img({ src: 'javascript:alert(1)' })))).toThrow()
  })
})

describe('insertImage / updateImage', () => {
  it('inserts a safe image and refuses an unsafe one', () => {
    const editor = setup()
    expect(editor.run(insertImage({ src: 'data:image/svg+xml;base64,PHN2Zz4=' }))).toBe(false)
    expect(editor.run(insertImage({ src: 'https://cdn.uz/a.png', alt: 'Logo' }))).toBe(true)
    expect(editor.getJSON().content).toContainEqual(
      img({ src: 'https://cdn.uz/a.png', alt: 'Logo' }),
    )
  })

  it('marks undescribed images for the kit and keeps decorative ones', () => {
    const editor = setup(undefined, docOf(img({ src: '/a.png' }), img({ src: '/b.png', alt: '' })))
    const [first, second] = Array.from(editor.pm.view?.dom.querySelectorAll('img') ?? [])
    expect(first?.getAttribute('data-alt-missing')).toBe('true')
    expect(first?.hasAttribute('alt')).toBe(false)
    expect(second?.getAttribute('alt')).toBe('')
    expect(second?.hasAttribute('data-alt-missing')).toBe(false)
  })

  it('updates the selected image', () => {
    const editor = setup(undefined, docOf(img({ src: '/a.png' })))
    const view = editor.pm.view
    view?.dispatch(view.state.tr.setSelection(NodeSelection.create(view.state.doc, 0)))
    expect(editor.run(updateImage({ alt: 'Diagram' }))).toBe(true)
    expect(editor.run(updateImage({ src: 'javascript:x' }))).toBe(false)
    expect(editor.getJSON().content[0]).toEqual(img({ src: '/a.png', alt: 'Diagram' }))
  })
})

describe('imageUpload', () => {
  it('shows an accessible progress placeholder, then inserts the image', async () => {
    let finish: (url: string) => void = () => {}
    let context: UploadContext | undefined
    const editor = setup({
      upload: (_file, ctx) => {
        context = ctx
        return new Promise((resolve) => {
          finish = resolve
        })
      },
      label: 'Rasm yuklanmoqda',
    })
    expect(paste(editor, [png()])).toBe(true)
    const placeholder = editor.pm.view?.dom.querySelector('[data-writeon-upload]')
    expect(placeholder?.getAttribute('role')).toBe('progressbar')
    expect(placeholder?.getAttribute('aria-label')).toBe('Rasm yuklanmoqda')
    context?.onProgress(0.42)
    expect(placeholder?.getAttribute('aria-valuenow')).toBe('42')
    finish('https://cdn.uz/up.png')
    await tick()
    expect(editor.pm.view?.dom.querySelector('[data-writeon-upload]')).toBeNull()
    expect(editor.getJSON().content).toContainEqual(img({ src: 'https://cdn.uz/up.png' }))
  })

  it('leaves pastes that carry HTML alone', () => {
    const upload = vi.fn(async () => '/x.png')
    const editor = setup({ upload })
    paste(editor, [png()], '<img src="https://site.uz/a.png">')
    expect(upload).not.toHaveBeenCalled()
  })

  it('refuses SVG and oversized files, reporting why', async () => {
    const errors: ImageUploadError[] = []
    const upload = vi.fn(async () => '/x.png')
    const editor = setup({ upload, maxSize: 5, onError: (e) => errors.push(e) })
    const svg = new File(['<svg onload="alert(1)"/>'], 'x.svg', { type: 'image/svg+xml' })
    uploadImages(editor, [svg, png('big.png', 6)])
    expect(errors.map((e) => e.code)).toEqual(['type', 'size'])
    expect(upload).not.toHaveBeenCalled()
  })

  it('removes the placeholder and reports a failed upload', async () => {
    const errors: ImageUploadError[] = []
    const editor = setup({
      upload: async () => {
        throw new Error('HTTP 500')
      },
      onError: (e) => errors.push(e),
    })
    uploadImages(editor, [png()])
    await tick()
    expect(errors[0]?.code).toBe('upload')
    expect(editor.pm.view?.dom.querySelector('[data-writeon-upload]')).toBeNull()
    expect(editor.getJSON().content).toEqual([p('ab')])
  })

  it('refuses an unsafe src returned by the upload', async () => {
    const errors: ImageUploadError[] = []
    const editor = setup({
      upload: async () => 'javascript:alert(1)',
      onError: (e) => errors.push(e),
    })
    uploadImages(editor, [png()])
    await tick()
    expect(errors[0]?.code).toBe('src')
    expect(editor.getJSON().content).toEqual([p('ab')])
  })

  it('aborts uploads when the editor is destroyed', () => {
    let signal: AbortSignal | undefined
    const editor = setup({
      upload: (_file, ctx) => {
        signal = ctx.signal
        return new Promise(() => {})
      },
    })
    uploadImages(editor, [png()])
    editor.destroy()
    expect(signal?.aborted).toBe(true)
  })

  it('returns false from uploadImages without imageUpload()', () => {
    expect(uploadImages(setup(), [png()])).toBe(false)
  })
})

describe('uploaders', () => {
  class FakeXHR {
    static last: FakeXHR
    method = ''
    url = ''
    headers: Record<string, string> = {}
    body: unknown
    status = 200
    responseText = '{"url":"https://cdn.uz/stored.png"}'
    withCredentials = false
    upload: {
      onprogress?: (e: { lengthComputable: boolean; loaded: number; total: number }) => void
    } = {}
    onload?: () => void
    onerror?: () => void
    onabort?: () => void
    constructor() {
      FakeXHR.last = this
    }
    open(method: string, url: string): void {
      this.method = method
      this.url = url
    }
    setRequestHeader(name: string, value: string): void {
      this.headers[name] = value
    }
    send(body: unknown): void {
      this.body = body
      queueMicrotask(() => {
        this.upload.onprogress?.({ lengthComputable: true, loaded: 5, total: 10 })
        this.onload?.()
      })
    }
    abort(): void {
      this.onabort?.()
    }
  }

  const ctx = (): UploadContext & { progress: number[] } => {
    const progress: number[] = []
    return { signal: new AbortController().signal, onProgress: (f) => progress.push(f), progress }
  }

  it('fetchUploader posts multipart and reads the url', async () => {
    vi.stubGlobal('XMLHttpRequest', FakeXHR)
    const context = ctx()
    const url = await fetchUploader({ url: '/api/upload', headers: { 'X-CSRF': 't' } })(
      png(),
      context,
    )
    expect(url).toBe('https://cdn.uz/stored.png')
    expect(FakeXHR.last.method).toBe('POST')
    expect(FakeXHR.last.headers).toEqual({ 'X-CSRF': 't' })
    expect((FakeXHR.last.body as FormData).get('file')).toBeInstanceOf(File)
    expect(context.progress).toEqual([0.5])
  })

  it('fetchUploader rejects on HTTP errors and missing url', async () => {
    vi.stubGlobal('XMLHttpRequest', FakeXHR)
    const upload = fetchUploader({ url: '/api/upload' })
    const failing = upload(png(), ctx())
    FakeXHR.last.status = 500
    await expect(failing).rejects.toThrow(/HTTP 500/)
    const empty = upload(png(), ctx())
    FakeXHR.last.responseText = '{}'
    await expect(empty).rejects.toThrow(/no "url"/)
  })

  it('presignedUploader PUTs the file and returns the public url', async () => {
    vi.stubGlobal('XMLHttpRequest', FakeXHR)
    const url = await presignedUploader({
      getTarget: async () => ({ uploadUrl: 'https://s3/x?sig', publicUrl: 'https://cdn.uz/x.png' }),
    })(png(), ctx())
    expect(url).toBe('https://cdn.uz/x.png')
    expect(FakeXHR.last.method).toBe('PUT')
    expect(FakeXHR.last.headers).toEqual({ 'Content-Type': 'image/png' })
  })
})
