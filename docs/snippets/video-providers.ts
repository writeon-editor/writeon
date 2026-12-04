import { advancedSchema } from '@writeon/advanced/schema'
import {
  defineVideoProvider,
  video,
  vimeo,
  youtube,
} from '@writeon/advanced/video'
import { basic } from '@writeon/core/presets'

// Another site's player, in a frame. Documents store only
// { provider: 'rutube', id }: the address is made here, by your code.
export const rutube = defineVideoProvider({
  // Stored in documents: never rename it.
  name: 'rutube',
  label: 'Rutube',
  // The only ids accepted. Anchored with ^…$, so an id cannot add a path.
  id: /^[0-9a-f]{32}$/,
  // Recognises an address someone pastes or types; null when it is not one.
  fromUrl: (url) =>
    url.match(
      /^https:\/\/rutube\.ru\/(?:video|play\/embed)\/([0-9a-f]{32})\/?$/,
    )?.[1] ?? null,
  // The player. Writeon refuses an address that is not https://.
  embed: (id, { start }) =>
    `https://rutube.ru/play/embed/${id}${start ? `?t=${start}` : ''}`,
  // The video's own page, for Markdown links.
  watch: (id) => `https://rutube.ru/video/${id}/`,
})

// Video files on your own server, played by the browser's <video>.
export const ourVideos = defineVideoProvider({
  name: 'cdn',
  label: 'Our videos',
  kind: 'file',
  id: /^\d{1,12}$/,
  fromUrl: (url) =>
    url.match(
      /^https:\/\/cdn\.example\.com\/videos\/(\d{1,12})\.mp4$/,
    )?.[1] ?? null,
  src: (id) => `https://cdn.example.com/videos/${id}.mp4`,
  poster: (id) => `https://cdn.example.com/videos/${id}.jpg`,
})

// One array for the editor and the server.
export const extensions = [
  ...basic(),
  advancedSchema(),
  video({ providers: [youtube(), vimeo(), rutube, ourVideos] }),
]
