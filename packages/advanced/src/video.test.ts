// @vitest-environment jsdom
import { createEditor, type DocJSON } from '@writeon/core'
import { undo } from '@writeon/core/commands'
import { basic } from '@writeon/core/presets'
import { fromHTML, toHTML } from '@writeon/html'
import { toMarkdown } from '@writeon/markdown'
import { validate } from '@writeon/server'
import { Fragment, Slice } from 'prosemirror-model'
import { NodeSelection, TextSelection } from 'prosemirror-state'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  defineVideoProvider,
  insertVideo,
  insertVideoFromUrl,
  parseVideoUrl,
  selectedVideo,
  updateVideo,
  type VideoProvider,
  video,
  videoProviders,
  vimeo,
  youtube,
} from './video'

const ID = 'dQw4w9WgXcQ'
const cdn = defineVideoProvider({
  name: 'cdn',
  label: 'Our videos',
  kind: 'file',
  id: /^\d{1,9}$/,
  fromUrl: (url) => url.match(/^https:\/\/cdn\.example\.com\/videos\/(\d+)\.mp4$/)?.[1] ?? null,
  src: (id) => `https://cdn.example.com/videos/${id}.mp4`,
  poster: (id) => `/posters/${id}.jpg`,
})
const providers = [youtube(), vimeo(), cdn]
const extensions = [...basic(), video({ providers })]

const doc = (...content: unknown[]) => ({ type: 'doc', schemaVersion: 1, content }) as DocJSON
const paragraph = (text?: string) =>
  text ? { type: 'paragraph', content: [{ type: 'text', text }] } : { type: 'paragraph' }
const node = (attrs: Record<string, unknown>) => ({
  type: 'video',
  attrs: { title: null, start: null, ...attrs },
})

afterEach(() => {
  vi.restoreAllMocks()
  document.body.innerHTML = ''
})

describe('youtube()', () => {
  const { fromUrl } = youtube()
  it.each([
    [`https://www.youtube.com/watch?v=${ID}`, { id: ID, start: null }],
    [`https://youtube.com/watch?v=${ID}&t=90`, { id: ID, start: 90 }],
    [`https://m.youtube.com/watch?v=${ID}&t=1m30s`, { id: ID, start: 90 }],
    [`https://youtu.be/${ID}?t=42`, { id: ID, start: 42 }],
    [`https://www.youtube.com/embed/${ID}?start=5`, { id: ID, start: 5 }],
    [`https://www.youtube-nocookie.com/embed/${ID}`, { id: ID, start: null }],
    [`https://www.youtube.com/shorts/${ID}`, { id: ID, start: null }],
    [`https://www.youtube.com/live/${ID}?t=1h2m3s`, { id: ID, start: 3723 }],
  ])('recognises %s', (url, expected) => {
    expect(fromUrl?.(url)).toEqual(expected)
  })

  it.each([
    `https://www.youtube.com.evil.example/watch?v=${ID}`,
    `https://evil.example/youtube.com/watch?v=${ID}`,
    'https://www.youtube.com/watch?v=short',
    `https://www.youtube.com/watch?v=${ID}/../x`,
    `javascript:alert(1)//youtu.be/${ID}`,
    'not a url',
    `https://www.youtube.com/channel/${ID}`,
  ])('refuses %s', (url) => {
    expect(fromUrl?.(url)).toBe(null)
  })

  it('plays from youtube-nocookie.com, or youtube.com when asked', () => {
    expect(youtube().embed(ID, { start: null })).toBe(
      `https://www.youtube-nocookie.com/embed/${ID}`,
    )
    expect(youtube({ noCookie: false }).embed(ID, { start: 30 })).toBe(
      `https://www.youtube.com/embed/${ID}?start=30`,
    )
    expect(youtube().watch?.(ID, { start: 30 })).toBe(`https://www.youtube.com/watch?v=${ID}&t=30s`)
  })
})

describe('vimeo()', () => {
  const provider = vimeo()
  it.each([
    ['https://vimeo.com/76979871', { id: '76979871', start: null }],
    ['https://vimeo.com/76979871#t=1m5s', { id: '76979871', start: 65 }],
    ['https://vimeo.com/76979871/abcdef1234', { id: '76979871/abcdef1234', start: null }],
    ['https://vimeo.com/channels/staffpicks/76979871', { id: '76979871', start: null }],
    [
      'https://player.vimeo.com/video/76979871?h=abcdef1234',
      { id: '76979871/abcdef1234', start: null },
    ],
  ])('recognises %s', (url, expected) => {
    expect(provider.fromUrl?.(url)).toEqual(expected)
  })

  it.each([
    'https://vimeo.com/about',
    'https://vimeo.com.evil.example/76979871',
    'https://player.vimeo.com/video/x',
  ])('refuses %s', (url) => {
    expect(provider.fromUrl?.(url)).toBe(null)
  })

  it('builds player and page addresses, with the hash of an unlisted video', () => {
    expect(provider.embed('76979871', { start: null })).toBe(
      'https://player.vimeo.com/video/76979871?dnt=1',
    )
    expect(provider.embed('76979871/abcdef1234', { start: 65 })).toBe(
      'https://player.vimeo.com/video/76979871?h=abcdef1234&dnt=1#t=65s',
    )
    expect(vimeo({ doNotTrack: false }).embed('1', { start: null })).toBe(
      'https://player.vimeo.com/video/1',
    )
    expect(provider.watch?.('76979871/abcdef1234', { start: null })).toBe(
      'https://vimeo.com/76979871/abcdef1234',
    )
  })
})

describe('defineVideoProvider()', () => {
  const base = { name: 'x', label: 'X', embed: (id: string) => `https://x.example/${id}` }
  it('rejects ids that are not anchored, stateful flags, bad names and missing addresses', () => {
    expect(() => defineVideoProvider({ ...base, id: /\d+/ })).toThrow(/anchored with \^…\$/)
    expect(() => defineVideoProvider({ ...base, id: /^\d+/ })).toThrow(/anchored/)
    expect(() => defineVideoProvider({ ...base, id: /^\d+$/g })).toThrow(/g or y flag/)
    expect(() => defineVideoProvider({ ...base, name: 'a b', id: /^\d+$/ })).toThrow(/name/)
    expect(() =>
      defineVideoProvider({ name: 'x', label: 'X', id: /^\d+$/ } as unknown as VideoProvider),
    ).toThrow(/needs `embed`/)
    expect(() =>
      defineVideoProvider({ name: 'x', label: 'X', kind: 'file', id: /^\d+$/ } as VideoProvider),
    ).toThrow(/needs `src`/)
    expect(defineVideoProvider({ ...base, id: /^\d+$/ }).name).toBe('x')
  })

  it('video() refuses two providers with one name', () => {
    expect(() => video({ providers: [youtube(), youtube()] })).toThrow(/two providers/)
  })
})

describe('HTML', () => {
  it('renders a YouTube player with a title, sandbox and lazy loading', () => {
    const html = toHTML(
      doc(node({ provider: 'youtube', id: ID, title: 'Launch day', start: 30 })),
      {
        extensions,
      },
    )
    expect(html).toBe(
      `<div class="writeon-video" data-video-provider="youtube" data-video-id="${ID}" data-video-start="30">` +
        `<iframe src="https://www.youtube-nocookie.com/embed/${ID}?start=30" title="Launch day" loading="lazy" ` +
        'sandbox="allow-scripts allow-same-origin allow-presentation allow-popups allow-popups-to-escape-sandbox" ' +
        'allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen="" ' +
        'referrerpolicy="strict-origin-when-cross-origin"></iframe></div>',
    )
  })

  it('names an untitled player after its provider', () => {
    const html = toHTML(doc(node({ provider: 'vimeo', id: '76979871' })), { extensions })
    expect(html).toContain('data-title-missing="true"><iframe')
    expect(html).toContain('title="Vimeo video"')
  })

  it('renders a file provider as <video> with a poster', () => {
    const html = toHTML(doc(node({ provider: 'cdn', id: '42', title: 'Store opening' })), {
      extensions,
    })
    expect(html).toBe(
      '<div class="writeon-video" data-video-provider="cdn" data-video-id="42">' +
        '<video src="https://cdn.example.com/videos/42.mp4" poster="/posters/42.jpg" controls="" ' +
        'preload="metadata" playsinline="" aria-label="Store opening"></video></div>',
    )
  })

  it('renders no player when a provider makes an address that is not https', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const plain = defineVideoProvider({
      name: 'plain',
      label: 'Plain',
      id: /^\d+$/,
      embed: (id) => `http://plain.example/${id}`,
    })
    const html = toHTML(doc(node({ provider: 'plain', id: '1' })), {
      extensions: [...basic(), video({ providers: [plain] })],
    })
    expect(html).toBe(
      '<div class="writeon-video" data-video-provider="plain" data-video-id="1" data-title-missing="true"></div>',
    )
    expect(warn).toHaveBeenCalledWith(expect.stringMatching(/must start with https:\/\//))
  })

  it('round-trips through its own HTML', () => {
    const original = doc(
      node({ provider: 'youtube', id: ID, title: 'Launch day', start: 30 }),
      node({ provider: 'vimeo', id: '76979871/abcdef1234' }),
      node({ provider: 'cdn', id: '42', title: 'Store opening' }),
    )
    const back = fromHTML(toHTML(original, { extensions }), { extensions })
    expect(back.content).toEqual(original.content)
  })

  it('reads Quill and other players of known providers, and drops other frames', () => {
    const parsed = fromHTML(
      `<iframe class="ql-video" frameborder="0" allowfullscreen="true" src="https://www.youtube.com/embed/${ID}"></iframe>` +
        '<iframe src="https://player.vimeo.com/video/76979871" title="Intro"></iframe>' +
        '<iframe src="https://evil.example/embed/x"></iframe>' +
        '<video controls><source src="https://cdn.example.com/videos/7.mp4"></video>' +
        '<video src="https://elsewhere.example/a.mp4"></video>',
      { extensions },
    )
    expect(parsed.content).toEqual([
      node({ provider: 'youtube', id: ID }),
      node({ provider: 'vimeo', id: '76979871', title: 'Intro' }),
      node({ provider: 'cdn', id: '7' }),
    ])
  })

  it('does not trust data attributes: the id must fit the provider', () => {
    const parsed = fromHTML(
      '<div data-video-provider="youtube" data-video-id="../../redirect"><iframe src="x"></iframe></div>' +
        '<div data-video-provider="nope" data-video-id="1"></div><p>after</p>',
      { extensions },
    )
    expect(parsed.content.some((block) => block.type === 'video')).toBe(false)
  })
})

describe('validate()', () => {
  it('keeps valid videos and removes unknown providers and ids that do not fit', () => {
    const result = validate(
      doc(
        node({ provider: 'youtube', id: ID, title: 'Ok' }),
        node({ provider: 'youtube', id: `${ID}/../../x` }),
        node({ provider: 'evil', id: '1' }),
        node({ provider: 'vimeo', id: '1', start: -5 }),
        node({ provider: 'vimeo', id: '2', title: 'Fine' }),
        paragraph('end'),
      ),
      { extensions },
    )
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.doc.content.filter((block) => block.type === 'video')).toEqual([
      node({ provider: 'youtube', id: ID, title: 'Ok' }),
      node({ provider: 'vimeo', id: '2', title: 'Fine' }),
    ])
    // A bad id fails the provider check; an unknown provider or a bad start
    // fails the attribute itself, and with no defaults the node goes too.
    expect(result.removed.map((issue) => issue.code)).toEqual([
      'invalid-attr',
      'invalid-attr',
      'invalid-content',
      'invalid-attr',
      'invalid-content',
    ])
    expect(result.removed[0]?.message).toMatch(/is not a YouTube id/)
  })

  it('renders no player for a bad id that skipped validate()', () => {
    const editor = createEditor({
      extensions,
      label: 'Text',
      content: doc(node({ provider: 'youtube', id: '../../redirect?to=evil' })),
    })
    const dom = document.createElement('div')
    document.body.append(dom)
    const mounted = createEditor({
      element: dom,
      extensions,
      label: 'Text',
      content: editor.getJSON(),
    })
    expect(dom.querySelector('iframe')).toBeNull()
    mounted.destroy()
    editor.destroy()
  })
})

describe('Markdown', () => {
  it('writes a link to the video page', () => {
    const markdown = toMarkdown(
      doc(
        node({ provider: 'youtube', id: ID, title: 'Launch [day]', start: 30 }),
        node({ provider: 'vimeo', id: '76979871' }),
        node({ provider: 'cdn', id: '42' }),
      ),
      { extensions },
    )
    expect(markdown.trim().split('\n\n')).toEqual([
      `[Launch \\[day\\]](https://www.youtube.com/watch?v=${ID}&t=30s)`,
      '[Vimeo video](https://vimeo.com/76979871)',
      '[Our videos video](https://cdn.example.com/videos/42.mp4)',
    ])
  })
})

describe('commands', () => {
  const editorWith = (...content: unknown[]) =>
    createEditor({ extensions, label: 'Text', content: doc(...content) })

  it('insertVideo() replaces an empty paragraph and leaves the cursor below', () => {
    const editor = editorWith(paragraph())
    expect(editor.run(insertVideo({ provider: 'youtube', id: ID, title: '  Launch  ' }))).toBe(true)
    expect(editor.getJSON().content).toEqual([
      node({ provider: 'youtube', id: ID, title: 'Launch' }),
      paragraph(),
    ])
    expect(editor.pm.state.selection).toBeInstanceOf(TextSelection)
  })

  it('insertVideo() goes after an empty list item line, which must stay a paragraph', () => {
    const editor = editorWith({
      type: 'bulletList',
      content: [{ type: 'listItem', content: [paragraph()] }],
    })
    editor.run((state, dispatch) => {
      dispatch?.(state.tr.setSelection(TextSelection.create(state.doc, 3)))
      return true
    })
    expect(editor.run(insertVideo({ provider: 'youtube', id: ID }))).toBe(true)
    const item = editor.getJSON().content?.[0]?.content?.[0]
    expect(item?.content?.map((child) => child.type)).toEqual(['paragraph', 'video', 'paragraph'])
    expect(editor.pm.state.selection.$from.parent.type.name).toBe('paragraph')
  })

  it('insertVideo() refuses unknown providers, bad ids and bad starts', () => {
    const editor = editorWith(paragraph())
    expect(editor.can(insertVideo({ provider: 'nope', id: '1' }))).toBe(false)
    expect(editor.can(insertVideo({ provider: 'youtube', id: 'short' }))).toBe(false)
    expect(editor.can(insertVideo({ provider: 'youtube', id: ID, start: 1.5 }))).toBe(false)
    expect(editor.can(insertVideo({ provider: 'youtube', id: ID, title: 'x'.repeat(501) }))).toBe(
      false,
    )
  })

  it('insertVideoFromUrl() reads the address; an own start wins', () => {
    const editor = editorWith(paragraph('text'))
    expect(editor.run(insertVideoFromUrl(`https://youtu.be/${ID}?t=42`, { title: 'Clip' }))).toBe(
      true,
    )
    expect(editor.getJSON().content[1]).toEqual(
      node({ provider: 'youtube', id: ID, title: 'Clip', start: 42 }),
    )
    expect(editor.can(insertVideoFromUrl('https://example.com/video'))).toBe(false)
    expect(
      editor.run(insertVideoFromUrl('https://vimeo.com/76979871#t=10s', { start: null })),
    ).toBe(true)
    expect(editor.getJSON().content.find((b) => b.attrs?.provider === 'vimeo')?.attrs?.start).toBe(
      null,
    )
  })

  it('updateVideo() changes the selected video; selectedVideo() reads it', () => {
    const editor = editorWith(paragraph(), node({ provider: 'youtube', id: ID }))
    expect(selectedVideo(editor)).toBe(null)
    expect(editor.can(updateVideo({ title: 'x' }))).toBe(false)
    editor.run((state, dispatch) => {
      dispatch?.(state.tr.setSelection(NodeSelection.create(state.doc, 2)))
      return true
    })
    expect(selectedVideo(editor)).toEqual({
      provider: 'youtube',
      id: ID,
      title: null,
      start: null,
      pos: 2,
    })
    expect(editor.run(updateVideo({ title: 'Launch', start: 12 }))).toBe(true)
    expect(editor.run(updateVideo({ provider: 'vimeo', id: '76979871' }))).toBe(true)
    expect(editor.getJSON().content[1]).toEqual(
      node({ provider: 'vimeo', id: '76979871', title: 'Launch', start: 12 }),
    )
    expect(editor.can(updateVideo({ id: 'nope' }))).toBe(false)
    expect(selectedVideo(editor)?.pos).toBe(2)
  })

  it('parseVideoUrl() and videoProviders() use only what is configured and insertable', () => {
    const hidden = defineVideoProvider({ ...youtube(), insertable: false })
    const editor = createEditor({
      extensions: [...basic(), video({ providers: [hidden, vimeo()] })],
      label: 'Text',
    })
    expect(videoProviders(editor).map((p) => p.name)).toEqual(['youtube', 'vimeo'])
    expect(parseVideoUrl(editor, `https://youtu.be/${ID}`)).toBe(null)
    expect(parseVideoUrl(editor, 'https://vimeo.com/5')).toEqual({
      provider: 'vimeo',
      id: '5',
      start: null,
    })
    // Still a valid stored video: it renders and validates.
    expect(editor.can(insertVideo({ provider: 'youtube', id: ID }))).toBe(true)
    const plain = createEditor({ extensions: basic(), label: 'Text' })
    expect(videoProviders(plain)).toEqual([])
    expect(plain.can(insertVideo({ provider: 'youtube', id: ID }))).toBe(false)
  })
})

describe('in the editor', () => {
  function mount(content: DocJSON, options: Parameters<typeof video>[0] = { providers }) {
    const element = document.createElement('div')
    document.body.append(element)
    const editor = createEditor({
      element,
      extensions: [...basic(), video(options)],
      label: 'Text',
      content,
    })
    const view = editor.pm.view
    if (!view) throw new Error('not mounted')
    return { editor, view, element }
  }
  const paste = (view: NonNullable<ReturnType<typeof mount>['view']>, text: string) =>
    view.someProp('handlePaste', (handle) =>
      handle(
        view,
        {
          clipboardData: { getData: (type: string) => (type === 'text/plain' ? text : '') },
        } as never,
        view.state.doc.slice(0, 0),
      ),
    ) ?? false

  it('a player takes clicks only while its video is selected', () => {
    const { editor, view, element } = mount(doc(paragraph(), node({ provider: 'youtube', id: ID })))
    const frame = element.querySelector('iframe') as HTMLIFrameElement
    expect(frame.style.pointerEvents).toBe('none')
    view.dispatch(view.state.tr.setSelection(NodeSelection.create(view.state.doc, 2)))
    const selected = element.querySelector('iframe') as HTMLIFrameElement
    expect(selected.closest('.writeon-video')?.classList.contains('ProseMirror-selectednode')).toBe(
      true,
    )
    expect(selected.style.pointerEvents).toBe('')
    editor.run(updateVideo({ title: 'Renamed' }))
    const redrawn = element.querySelector('iframe') as HTMLIFrameElement
    expect(redrawn.title).toBe('Renamed')
    expect(redrawn.style.pointerEvents).toBe('')
    view.dispatch(view.state.tr.setSelection(TextSelection.create(view.state.doc, 1)))
    expect((element.querySelector('iframe') as HTMLIFrameElement).style.pointerEvents).toBe('none')
    editor.destroy()
  })

  it('a pasted address alone in an empty paragraph becomes a video; Mod-z gives the address back', () => {
    const { editor, view } = mount(doc(paragraph()))
    expect(paste(view, `  https://youtu.be/${ID}?t=5  `)).toBe(true)
    expect(editor.getJSON().content[0]).toEqual(node({ provider: 'youtube', id: ID, start: 5 }))
    expect(selectedVideo(editor)?.id).toBe(ID)
    editor.run(undo())
    expect(editor.getJSON().content).toEqual([paragraph(`https://youtu.be/${ID}?t=5`)])
    editor.destroy()
  })

  it('reads the pasted slice when the paste has no clipboard text', () => {
    const { editor, view } = mount(doc(paragraph()))
    const { schema } = view.state
    const block = schema.nodes.paragraph?.create(null, schema.text('https://vimeo.com/76979871'))
    if (!block) throw new Error('no paragraph')
    const slice = new Slice(Fragment.from(block), 1, 1)
    // Like view.pasteText(): a paste event without clipboard data.
    view.someProp('handlePaste', (handle) => handle(view, {} as never, slice))
    expect(editor.getJSON().content[0]).toEqual(node({ provider: 'vimeo', id: '76979871' }))
    editor.destroy()
  })

  it('other pastes are left alone', () => {
    const { view } = mount(doc(paragraph('text')))
    // Not an empty paragraph.
    expect(paste(view, `https://youtu.be/${ID}`)).toBe(false)
    const empty = mount(doc(paragraph()))
    expect(paste(empty.view, `watch https://youtu.be/${ID}`)).toBe(false)
    expect(paste(empty.view, 'https://example.com/video')).toBe(false)
    // The first line of a list item cannot be a video: the address stays text.
    const list = mount(
      doc({ type: 'bulletList', content: [{ type: 'listItem', content: [paragraph()] }] }),
    )
    list.view.dispatch(
      list.view.state.tr.setSelection(TextSelection.create(list.view.state.doc, 3)),
    )
    expect(paste(list.view, `https://youtu.be/${ID}`)).toBe(false)
    const off = mount(doc(paragraph()), { providers, paste: false })
    expect(paste(off.view, `https://youtu.be/${ID}`)).toBe(false)
  })
})
