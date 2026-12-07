/**
 * Video blocks from providers you allow: YouTube and Vimeo are built in, and
 * `defineVideoProvider()` adds your own (another site's player, or video
 * files on your server). Documents store only `{ provider, id, title, start }`;
 * the player address is made by the provider's code, never read from the
 * document, so a document cannot point a frame at another site. Small and
 * eager: add `video()` to the editor from the start, like `advancedSchema()`.
 *
 * @packageDocumentation
 * @module @writeon/advanced/video
 */

import type { Command, Editor } from '@writeon/core'
import { defineExtension, type Extension } from '@writeon/core/extension'
import { closeHistory } from 'prosemirror-history'
import { type DOMOutputSpec, DOMSerializer, type Node as PMNode } from 'prosemirror-model'
import { type EditorState, NodeSelection, Plugin, TextSelection } from 'prosemirror-state'
import type { EditorView, NodeView } from 'prosemirror-view'

// --- providers --------------------------------------------------------------

/** Where a video starts, for building its addresses. */
export interface VideoTime {
  /** Seconds from the start, or null for the beginning. */
  start: number | null
}

/** What `fromUrl()` recognised in an address: the id, and a start time if the address had one. */
export interface VideoMatch {
  /** The video's id, as `id` accepts it. */
  id: string
  /** Seconds from the start (`?t=90`), if the address has it. */
  start?: number | null
}

/** The fields every video provider has. */
export interface VideoProviderBase {
  /**
   * Stored in documents, e.g. `'youtube'`. Letters, digits, `-` and `_`.
   * Never rename or remove a provider: stored videos of an unknown provider
   * are dropped by `validate()`. Set `insertable: false` to stop offering it.
   */
  name: string
  /** Shown to people, e.g. `'YouTube'`. */
  label: string
  /**
   * The shape of a valid id, anchored with `^…$`, e.g. `/^[\w-]{11}$/`. Keep it
   * strict: it is what stops an id from adding a path or a query to the address.
   */
  id: RegExp
  /**
   * Recognise an address someone pasted or typed (the whole URL as text):
   * return the id (or `{ id, start }`), or null when it is not this provider's.
   */
  fromUrl?: (url: string) => string | VideoMatch | null
  /** The public page of a video, for Markdown links. Default: the player address. */
  watch?: (id: string, time: VideoTime) => string
  /** Offered when adding a video (dialogs, paste). Default true. */
  insertable?: boolean
}

/** A provider whose videos play in a frame (`<iframe>`), like YouTube. */
export interface FrameVideoProvider extends VideoProviderBase {
  /** A player in a frame. The default. */
  kind?: 'iframe'
  /** The player's address; must start with `https://`. */
  embed: (id: string, time: VideoTime) => string
  /**
   * The frame's `sandbox`. Default: scripts, its own origin, full screen and
   * pop-ups (to open the video on the provider's site), but no navigating
   * your page.
   */
  sandbox?: string
  /** The frame's `allow` (permissions). Default: encrypted media, picture-in-picture, full screen, autoplay after a click. */
  allow?: string
}

/** A provider of video files, played by the browser's `<video>`, like your own CDN. */
export interface FileVideoProvider extends VideoProviderBase {
  /** A video file. */
  kind: 'file'
  /** The file's address: `https://…` or a path on your site (`/videos/1.mp4`). */
  src: (id: string) => string
  /** An image shown before playing, same rules as `src`. */
  poster?: (id: string) => string
}

/** A video provider for `video({ providers })`. */
export type VideoProvider = FrameVideoProvider | FileVideoProvider

const NAME = /^[a-z0-9_-]{1,64}$/i

/**
 * Check a provider and return it. Throws a `TypeError` that says what to fix:
 * a name that cannot be stored, an `id` pattern that is not anchored with
 * `^…$` (an unanchored one would accept `abc/../../other`) or uses the `g` or
 * `y` flag, or no `embed` / `src`.
 *
 * @example
 * ```ts
 * const rutube = defineVideoProvider({
 *   name: 'rutube',
 *   label: 'Rutube',
 *   id: /^[0-9a-f]{32}$/,
 *   fromUrl: (url) => url.match(/rutube\.ru\/(?:video|play\/embed)\/([0-9a-f]{32})/)?.[1] ?? null,
 *   embed: (id, { start }) => `https://rutube.ru/play/embed/${id}${start ? `?t=${start}` : ''}`,
 * })
 * ```
 */
export function defineVideoProvider<P extends VideoProvider>(provider: P): P {
  const problem = !NAME.test(provider.name)
    ? 'needs a name of letters, digits, - or _'
    : !provider.label
      ? 'needs a label'
      : !(provider.id instanceof RegExp) ||
          !provider.id.source.startsWith('^') ||
          !provider.id.source.endsWith('$') ||
          /[gy]/.test(provider.id.flags)
        ? 'needs an `id` pattern anchored with ^…$ and without the g or y flag'
        : provider.kind === 'file'
          ? typeof provider.src !== 'function'
            ? 'needs `src` (kind: "file")'
            : null
          : typeof provider.embed !== 'function'
            ? 'needs `embed`'
            : null
  if (problem) {
    throw new TypeError(`[writeon] defineVideoProvider(): "${provider.name}" ${problem}.`)
  }
  return provider
}

/** Seconds from `90`, `90s`, `1m30s` or `1h2m3s`; null for anything else. */
function seconds(value: string | null | undefined): number | null {
  if (!value) return null
  const match = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/.exec(value)
  if (!match || value === '') return null
  const [, h, m, s] = match
  const total = Number(h ?? 0) * 3600 + Number(m ?? 0) * 60 + Number(s ?? 0)
  return total > 0 && total <= MAX_START ? total : null
}

function parse(url: string): URL | null {
  try {
    const parsed = new URL(url.trim())
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed : null
  } catch {
    return null
  }
}

const YOUTUBE_ID = /^[\w-]{11}$/

/** Options for `youtube()`. */
export interface YouTubeOptions {
  /**
   * Play from `www.youtube-nocookie.com`, which sets no cookies until the
   * video is played. Default true. Your CSP's `frame-src` must allow the host.
   */
  noCookie?: boolean
}

/**
 * YouTube: ids of 11 characters, from `youtube.com/watch?v=`, `youtu.be/`,
 * `/embed/`, `/shorts/` and `/live/` addresses (with `t=` or `start=`).
 * Plays from `https://www.youtube-nocookie.com/embed/…` by default.
 */
export function youtube(options: YouTubeOptions = {}): FrameVideoProvider {
  const host = options.noCookie === false ? 'www.youtube.com' : 'www.youtube-nocookie.com'
  return defineVideoProvider({
    name: 'youtube',
    label: 'YouTube',
    id: YOUTUBE_ID,
    fromUrl: (text) => {
      const url = parse(text)
      if (!url) return null
      const domain = url.hostname.replace(/^(?:www|m|music)\./, '')
      const parts = url.pathname.split('/').filter(Boolean)
      let id: string | null | undefined = null
      if (domain === 'youtu.be') id = parts[0]
      else if (domain === 'youtube.com' || domain === 'youtube-nocookie.com') {
        if (parts[0] === 'watch') id = url.searchParams.get('v')
        else if (['embed', 'shorts', 'live', 'v'].includes(parts[0] ?? '')) id = parts[1]
      }
      if (!id || !YOUTUBE_ID.test(id)) return null
      const time = url.searchParams.get('t') ?? url.searchParams.get('start')
      return { id, start: seconds(time) }
    },
    embed: (id, { start }) => `https://${host}/embed/${id}${start ? `?start=${start}` : ''}`,
    watch: (id, { start }) => `https://www.youtube.com/watch?v=${id}${start ? `&t=${start}s` : ''}`,
  })
}

const VIMEO_ID = /^\d{1,12}(?:\/[\da-f]{6,32})?$/

/** Options for `vimeo()`. */
export interface VimeoOptions {
  /** Ask Vimeo not to track the viewer (`dnt=1`). Default true. */
  doNotTrack?: boolean
}

/**
 * Vimeo: numeric ids, and `id/hash` for unlisted videos, from `vimeo.com/…`
 * and `player.vimeo.com/video/…` addresses (with `#t=`). Plays from
 * `https://player.vimeo.com/video/…`.
 */
export function vimeo(options: VimeoOptions = {}): FrameVideoProvider {
  const dnt = options.doNotTrack !== false
  const time = (start: number | null) => (start ? `#t=${start}s` : '')
  return defineVideoProvider({
    name: 'vimeo',
    label: 'Vimeo',
    id: VIMEO_ID,
    fromUrl: (text) => {
      const url = parse(text)
      if (!url) return null
      const parts = url.pathname.split('/').filter(Boolean)
      let id: string | undefined
      if (url.hostname === 'player.vimeo.com' && parts[0] === 'video') {
        const hash = url.searchParams.get('h')
        id = hash ? `${parts[1]}/${hash}` : parts[1]
      } else if (url.hostname === 'vimeo.com' || url.hostname === 'www.vimeo.com') {
        const at = parts.findIndex((part) => /^\d+$/.test(part))
        if (at >= 0)
          id = /^[\da-f]+$/.test(parts[at + 1] ?? '') ? `${parts[at]}/${parts[at + 1]}` : parts[at]
      }
      if (!id || !VIMEO_ID.test(id)) return null
      return { id, start: seconds(/t=([\dhms]+)/.exec(url.hash)?.[1]) }
    },
    embed: (id, { start }) => {
      const [number, hash] = id.split('/')
      const query = [hash && `h=${hash}`, dnt && 'dnt=1'].filter(Boolean).join('&')
      return `https://player.vimeo.com/video/${number}${query ? `?${query}` : ''}${time(start)}`
    },
    watch: (id, { start }) => `https://vimeo.com/${id}${time(start)}`,
  })
}

// --- the node ---------------------------------------------------------------

/** Options for `video()`. */
export interface VideoOptions {
  /** The providers documents may use. Default: `[youtube(), vimeo()]`. */
  providers?: readonly VideoProvider[]
  /**
   * A video address pasted alone into an empty paragraph becomes a video;
   * one `Mod-z` turns it back into the address. Default true.
   */
  paste?: boolean
}

/** The attributes of a video node. */
export interface VideoAttrs {
  /** A provider's `name`. */
  provider: string
  /** The video's id at that provider, matching its `id` pattern. */
  id: string
  /** What the video is about, for screen readers (the frame's `title`). */
  title?: string | null
  /** Seconds from the start, or null. */
  start?: number | null
}

const MAX_START = 86_400 * 7
const MAX_TITLE = 500
const DEFAULT_SANDBOX =
  'allow-scripts allow-same-origin allow-presentation allow-popups allow-popups-to-escape-sandbox'
const DEFAULT_ALLOW = 'autoplay; encrypted-media; picture-in-picture; fullscreen'

const isStart = (value: unknown): value is number | null =>
  value === null ||
  (Number.isInteger(value) && (value as number) >= 0 && (value as number) <= MAX_START)

/** An address a video may load: https, or a path on the same site for files. */
const safeAddress = (value: string, file: boolean): boolean =>
  value.startsWith('https://') || (file && value.startsWith('/') && !value.startsWith('//'))

function warn(message: string): void {
  // Only while developing: a provider that returns an address Writeon refuses.
  if (
    (globalThis as { process?: { env?: { NODE_ENV?: string } } }).process?.env?.NODE_ENV !==
    'production'
  ) {
    console.warn(`[writeon] ${message}`)
  }
}

/**
 * Video blocks from the providers you allow (`youtube()` and `vimeo()` by
 * default). Stores `{ provider, id, title, start }`; renders a
 * `<div class="writeon-video" data-video-provider data-video-id>` around an
 * `<iframe>` (or a `<video>` for `kind: 'file'`). Pasted frames and links of
 * these providers become videos; other frames are dropped. In the editor a
 * click selects the video, and a selected video plays.
 *
 * @example
 * ```ts
 * createEditor({ extensions: [...basic(), video()], label: 'Post' })
 * video({ providers: [youtube(), vimeo(), rutube] })
 * ```
 */
export const video: (options?: VideoOptions) => Extension = /* @__PURE__ */ defineExtension(
  (options: VideoOptions = {}) => {
    const providers = (options.providers ?? [youtube(), vimeo()]).map(defineVideoProvider)
    const byName = new Map<string, VideoProvider>()
    for (const provider of providers) {
      if (byName.has(provider.name)) {
        throw new TypeError(`[writeon] video(): two providers are named "${provider.name}".`)
      }
      byName.set(provider.name, provider)
    }
    const problem = (attrs: Record<string, unknown>): string | null => {
      const provider = byName.get(attrs.provider as string)
      if (!provider) return `unknown provider ${JSON.stringify(attrs.provider)}`
      if (typeof attrs.id !== 'string' || !provider.id.test(attrs.id))
        return `${JSON.stringify(attrs.id)} is not a ${provider.label} id`
      return null
    }
    const read = (element: HTMLElement): VideoAttrs | false => {
      const player = element.querySelector('iframe, video')
      const attrs = {
        provider: element.getAttribute('data-video-provider') ?? '',
        id: element.getAttribute('data-video-id') ?? '',
        // An untitled video's player is named after its provider; that is not its title.
        title: element.hasAttribute('data-title-missing') ? null : titleOf(player),
        start: seconds(element.getAttribute('data-video-start')),
      }
      return problem(attrs) ? false : attrs
    }
    // The video's page (watch), or its player: for Markdown links and the edit dialog.
    const address = (attrs: Required<VideoAttrs>): string | null => {
      const provider = byName.get(attrs.provider)
      if (!provider || problem(attrs)) return null
      const time = { start: attrs.start }
      return (
        provider.watch?.(attrs.id, time) ??
        (provider.kind === 'file' ? provider.src(attrs.id) : provider.embed(attrs.id, time))
      )
    }
    const fromSrc = (src: string | null, kind: 'iframe' | 'file', player: Element) => {
      const match = src ? matchUrl(providers, src, kind) : null
      return match ? { ...match, title: titleOf(player) } : false
    }
    return {
      name: 'video',
      nodes: {
        video: {
          group: 'block',
          atom: true,
          selectable: true,
          draggable: true,
          // Read by the commands and the UI.
          providers,
          // Read by createVideoDialog() in @writeon/ui, which does not import this module.
          videoCommands: {
            parse: (url: string) => matchUrl(providers, url, null, true),
            address,
            insert: (attrs: VideoAttrs) => insertVideo(attrs),
            update: (attrs: Partial<VideoAttrs>) => updateVideo(attrs),
          },
          attrs: {
            provider: {
              validate: (value: unknown) => {
                if (typeof value !== 'string' || !byName.has(value)) {
                  throw new RangeError(`[writeon] Unknown video provider: ${JSON.stringify(value)}`)
                }
              },
            },
            id: {
              validate: (value: unknown) => {
                if (typeof value !== 'string' || value.length === 0 || value.length > 200) {
                  throw new RangeError('[writeon] A video id must be text of 1 to 200 characters.')
                }
              },
            },
            title: {
              default: null,
              validate: (value: unknown) => {
                if (value !== null && (typeof value !== 'string' || value.length > MAX_TITLE)) {
                  throw new RangeError(
                    `[writeon] A video title must be null or text of up to ${MAX_TITLE} characters.`,
                  )
                }
              },
            },
            start: {
              default: null,
              validate: (value: unknown) => {
                if (!isStart(value)) {
                  throw new RangeError(
                    '[writeon] A video start must be null or a whole number of seconds.',
                  )
                }
              },
            },
          },
          // Read by validate() from @writeon/server: the id must fit its provider.
          validateAttrs: (attrs: Record<string, unknown>) => {
            const error = problem(attrs)
            return error ? `Video: ${error}.` : null
          },
          // Read by toMarkdown(): a link to the video's page.
          markdownLink: (node: PMNode) => {
            const href = address(node.attrs as Required<VideoAttrs>)
            const label = byName.get(node.attrs.provider as string)?.label
            return href
              ? { text: (node.attrs.title as string | null) || `${label} video`, href }
              : null
          },
          parseDOM: [
            { tag: 'div[data-video-provider]', getAttrs: read, priority: 60 },
            {
              tag: 'iframe[src]',
              getAttrs: (element: HTMLElement) =>
                fromSrc(element.getAttribute('src'), 'iframe', element),
            },
            {
              tag: 'video',
              getAttrs: (element: HTMLElement) =>
                fromSrc(
                  element.getAttribute('src') ??
                    element.querySelector('source')?.getAttribute('src') ??
                    null,
                  'file',
                  element,
                ),
            },
          ],
          toDOM: (node: PMNode) => render(node, byName.get(node.attrs.provider as string), problem),
        },
      },
      plugins: () => [
        new Plugin({
          props: {
            nodeViews: { video: (node) => new VideoView(node) },
            handlePaste: (view, event, slice) =>
              options.paste !== false &&
              pasteAddress(
                view,
                // The clipboard's text, or the parsed slice's when a paste has no
                // clipboard data (view.pasteText(), some browsers' paste events).
                event.clipboardData?.getData('text/plain') ||
                  slice.content.textBetween(0, slice.content.size, '\n'),
              ),
          },
        }),
      ],
    }
  },
)

function titleOf(player: Element | null): string | null {
  const title = (player?.getAttribute('title') ?? player?.getAttribute('aria-label'))?.trim()
  return title ? title.slice(0, MAX_TITLE) : null
}

function render(
  node: PMNode,
  provider: VideoProvider | undefined,
  problem: (attrs: Record<string, unknown>) => string | null,
): DOMOutputSpec {
  const id = node.attrs.id as string
  const start = node.attrs.start as number | null
  const wrapper: Record<string, string> = {
    class: 'writeon-video',
    'data-video-provider': node.attrs.provider as string,
    'data-video-id': id,
  }
  if (start) wrapper['data-video-start'] = String(start)
  // Like an image's data-alt-missing: lets a UI ask for a title.
  if (!node.attrs.title) wrapper['data-title-missing'] = 'true'
  const title = (node.attrs.title as string | null) || `${provider?.label ?? 'Video'} video`
  // Checked again here: an id that does not fit gets no player at all.
  if (!provider || problem(node.attrs)) return ['div', wrapper]
  const file = provider.kind === 'file'
  const src = file ? provider.src(id) : provider.embed(id, { start })
  if (!safeAddress(src, file)) {
    warn(
      `video provider "${provider.name}" made the address ${JSON.stringify(src)}; it must start with https://${file ? ' or /' : ''}.`,
    )
    return ['div', wrapper]
  }
  if (provider.kind === 'file') {
    const poster = provider.poster?.(id)
    return [
      'div',
      wrapper,
      [
        'video',
        {
          src: start ? `${src}#t=${start}` : src,
          ...(poster && safeAddress(poster, true) ? { poster } : {}),
          controls: '',
          preload: 'metadata',
          playsinline: '',
          'aria-label': title,
        },
      ],
    ]
  }
  return [
    'div',
    wrapper,
    [
      'iframe',
      {
        src,
        title,
        loading: 'lazy',
        sandbox: provider.sandbox ?? DEFAULT_SANDBOX,
        allow: provider.allow ?? DEFAULT_ALLOW,
        allowfullscreen: '',
        referrerpolicy: 'strict-origin-when-cross-origin',
      },
    ],
  ]
}

/**
 * In the editor the player takes no clicks until the video is selected, so a
 * click selects it (to move, edit or delete it) and the next one plays.
 */
class VideoView implements NodeView {
  dom: HTMLElement

  constructor(private node: PMNode) {
    this.dom = this.draw(node)
  }

  private draw(node: PMNode): HTMLElement {
    const spec = node.type.spec.toDOM?.(node) as DOMOutputSpec
    const { dom } = DOMSerializer.renderSpec(document, spec)
    const element = dom as HTMLElement
    this.player(element)?.style.setProperty('pointer-events', 'none')
    return element
  }

  private player(element = this.dom): HTMLElement | null {
    return element.querySelector('iframe, video')
  }

  update(node: PMNode): boolean {
    if (node.type !== this.node.type) return false
    if (!node.sameMarkup(this.node)) {
      const next = this.draw(node)
      next.className = this.dom.className
      if (this.dom.classList.contains('ProseMirror-selectednode'))
        this.player(next)?.style.removeProperty('pointer-events')
      this.dom.replaceWith(next)
      this.dom = next
    }
    this.node = node
    return true
  }

  selectNode(): void {
    this.dom.classList.add('ProseMirror-selectednode')
    this.player()?.style.removeProperty('pointer-events')
  }

  deselectNode(): void {
    this.dom.classList.remove('ProseMirror-selectednode')
    this.player()?.style.setProperty('pointer-events', 'none')
  }

  ignoreMutation(): boolean {
    return true
  }
}

function pasteAddress(view: EditorView, text: string | undefined): boolean {
  const address = text?.trim()
  if (!address || /\s/.test(address)) return false
  const { state } = view
  const { $from, empty } = state.selection
  const type = state.schema.nodes.video
  if (!type || !empty || $from.parent.type !== state.schema.nodes.paragraph) return false
  if ($from.parent.content.size > 0) return false
  // Only where a video can take the paragraph's place (not the first line of a list item).
  const index = $from.index(-1)
  if (!$from.node(-1).canReplaceWith(index, index + 1, type)) return false
  const match = matchUrl(providersOf(state), address, null, true)
  if (!match) return false
  // First the address as text, then the video in its own undo step, so one
  // Mod-z gives the address back.
  view.dispatch(state.tr.insertText(address))
  const after = view.state
  const paragraph = after.selection.$from
  const tr = after.tr.replaceWith(
    paragraph.before(),
    paragraph.after(),
    type.create({ provider: match.provider, id: match.id, start: match.start ?? null }),
  )
  tr.setSelection(NodeSelection.create(tr.doc, paragraph.before()))
  view.dispatch(closeHistory(tr).scrollIntoView())
  return true
}

// --- commands and helpers -----------------------------------------------------

function providersOf(state: EditorState): readonly VideoProvider[] {
  return (state.schema.nodes.video?.spec.providers as readonly VideoProvider[] | undefined) ?? []
}

function matchUrl(
  providers: readonly VideoProvider[],
  url: string,
  kind: 'iframe' | 'file' | null,
  insertableOnly = false,
): ParsedVideoUrl | null {
  for (const provider of providers) {
    if (kind && (provider.kind ?? 'iframe') !== kind) continue
    if (insertableOnly && provider.insertable === false) continue
    let found: string | VideoMatch | null = null
    try {
      found = provider.fromUrl?.(url) ?? null
    } catch {
      found = null
    }
    if (!found) continue
    const match = typeof found === 'string' ? { id: found } : found
    if (!provider.id.test(match.id)) continue
    return {
      provider: provider.name,
      id: match.id,
      start: isStart(match.start ?? null) ? (match.start ?? null) : null,
    }
  }
  return null
}

/** A video address that a provider recognised, from `parseVideoUrl()`. */
export interface ParsedVideoUrl {
  /** The provider's `name`. */
  provider: string
  /** The video's id at that provider. */
  id: string
  /** Seconds from the start given in the address, or null. */
  start: number | null
}

/** Options for `insertVideoFromUrl()`. */
export interface InsertVideoFromUrlOptions {
  /** What the video is about, for screen readers. */
  title?: string | null
  /** Seconds from the start; wins over a start in the address. */
  start?: number | null
}

/** The providers of `video()` in this editor, in order; empty without it. */
export function videoProviders(editor: Editor): readonly VideoProvider[] {
  return providersOf(editor.pm.state)
}

/**
 * Which provider and id an address is, among this editor's providers that
 * are `insertable`: `{ provider, id, start }`, or null when none recognises it.
 *
 * @example
 * ```ts
 * parseVideoUrl(editor, 'https://youtu.be/dQw4w9WgXcQ?t=42')
 * // { provider: 'youtube', id: 'dQw4w9WgXcQ', start: 42 }
 * ```
 */
export function parseVideoUrl(editor: Editor, url: string): ParsedVideoUrl | null {
  return matchUrl(providersOf(editor.pm.state), url, null, true)
}

/** The selected video: its attributes and position. */
export interface SelectedVideo extends Required<VideoAttrs> {
  /** Its position in the document. */
  pos: number
}

/** The selected video, or null. */
export function selectedVideo(editor: Editor): SelectedVideo | null {
  return selectedIn(editor.pm.state)
}

function selectedIn(state: EditorState): SelectedVideo | null {
  const { selection } = state
  if (!(selection instanceof NodeSelection) || selection.node.type.name !== 'video') return null
  const { provider, id, title, start } = selection.node.attrs as Required<VideoAttrs>
  return { provider, id, title, start, pos: selection.from }
}

/** The attributes, if they fit the schema and the provider; null otherwise. */
function checked(state: EditorState, attrs: VideoAttrs): Required<VideoAttrs> | null {
  const type = state.schema.nodes.video
  if (!type) return null
  const full = {
    provider: attrs.provider,
    id: attrs.id,
    title: attrs.title?.trim() || null,
    start: attrs.start ?? null,
  }
  try {
    type.create(full)
  } catch {
    return null
  }
  const validate = type.spec.validateAttrs as (a: VideoAttrs) => string | null
  return validate(full) ? null : full
}

/**
 * Insert a video: in place of an empty paragraph (after it where the schema
 * needs the paragraph, as in a list item's first line), after the paragraph
 * holding the cursor (text is never split) or after a selected node. The cursor ends
 * in the paragraph below. Fails (returns false) for an unknown provider or an
 * id that does not fit it.
 *
 * @example
 * ```ts
 * editor.run(insertVideo({ provider: 'youtube', id: 'dQw4w9WgXcQ', title: 'Launch day' }))
 * ```
 */
export function insertVideo(attrs: VideoAttrs): Command {
  return (state, dispatch) => {
    const type = state.schema.nodes.video
    const valid = checked(state, attrs)
    if (!type || !valid) return false
    const node = type.create(valid)
    const { selection } = state
    let from: number
    let to: number
    if (selection instanceof NodeSelection) {
      from = to = selection.to
    } else {
      const { $from } = selection
      if (!$from.parent.isTextblock || $from.depth < 1) return false
      from = to = $from.after()
      // In place of an empty paragraph, where the schema allows it (not the first
      // line of a list item, which must stay a paragraph: there, after it).
      const index = $from.index(-1)
      if (
        $from.parent.content.size === 0 &&
        selection.empty &&
        $from.node(-1).canReplaceWith(index, index + 1, type)
      ) {
        from = $from.before()
      }
    }
    const $at = state.doc.resolve(from)
    const index = $at.index()
    if (!$at.parent.canReplaceWith(index, to > from ? index + 1 : index, type)) return false
    if (dispatch) {
      const tr = state.tr.replaceWith(from, to, node)
      // The cursor goes after the video, in a paragraph (made if needed).
      const end = from + node.nodeSize
      if (!tr.doc.resolve(end).nodeAfter?.isTextblock && state.schema.nodes.paragraph) {
        tr.insert(end, state.schema.nodes.paragraph.create())
      }
      tr.setSelection(TextSelection.create(tr.doc, end + 1))
      dispatch(tr.scrollIntoView())
    }
    return true
  }
}

/**
 * Insert the video at an address (`https://youtu.be/…`), as `insertVideo()`.
 * Fails when none of the editor's insertable providers recognises it. A
 * `start` given here wins over one in the address.
 */
export function insertVideoFromUrl(url: string, options: InsertVideoFromUrlOptions = {}): Command {
  return (state, dispatch, view) => {
    const match = matchUrl(providersOf(state), url, null, true)
    if (!match) return false
    return insertVideo({
      ...match,
      title: options.title ?? null,
      start: options.start !== undefined ? options.start : match.start,
    })(state, dispatch, view)
  }
}

/**
 * Change the selected video: any of its attributes (another address is
 * another `provider` and `id`). Fails when the result does not fit.
 */
export function updateVideo(attrs: Partial<VideoAttrs>): Command {
  return (state, dispatch) => {
    const selected = selectedIn(state)
    if (!selected) return false
    const { pos, ...current } = selected
    const valid = checked(state, { ...current, ...attrs })
    if (!valid) return false
    if (dispatch) {
      const tr = state.tr.setNodeMarkup(pos, undefined, valid)
      tr.setSelection(NodeSelection.create(tr.doc, pos))
      dispatch(tr)
    }
    return true
  }
}
