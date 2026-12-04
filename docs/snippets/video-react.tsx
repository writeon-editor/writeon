import {
  type VideoAttrs,
  vimeo,
  youtube,
} from '@writeon/advanced/video'

// The same providers as the editor (not the whole extension: only addresses).
const providers = { youtube: youtube(), vimeo: vimeo() }

// A video from the stored JSON, in your own markup.
export function Video({ attrs }: { attrs: VideoAttrs }) {
  const provider = providers[attrs.provider as keyof typeof providers]
  // Check the id again: this JSON may not have been through validate().
  if (!provider || !provider.id.test(attrs.id)) return null
  const title = attrs.title || `${provider.label} video`

  return (
    <figure className="post-video">
      <iframe
        src={provider.embed(attrs.id, { start: attrs.start ?? null })}
        title={title}
        loading="lazy"
        allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
        allowFullScreen
        referrerPolicy="strict-origin-when-cross-origin"
        style={{ width: '100%', aspectRatio: '16 / 9', border: 0 }}
      />
      {attrs.title && <figcaption>{attrs.title}</figcaption>}
    </figure>
  )
}
