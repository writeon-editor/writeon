---
description: "Videos from YouTube, Vimeo or providers you define: stored as a provider and an id, checked on the server, with the CSP and PHP sanitizer settings."
---

# Videos

`video()` from `@writeon/advanced/video` adds video blocks. A document never stores a player address, only which provider and which video:

```json
{
  "type": "video",
  "attrs": {
    "provider": "youtube",
    "id": "dQw4w9WgXcQ",
    "title": "Launch day",
    "start": 30
  }
}
```

The address of the player is made by the provider's code, in your app. So a document, even one forged and sent to your server, cannot put another site in a frame on your page: there is no address in it to change. `validate()` checks the id against the provider's pattern, and the editor checks it again before it shows a player.

| Attribute | What it is |
| --- | --- |
| `provider` | the `name` of a provider you configured: `'youtube'`, `'vimeo'` or your own |
| `id` | the video at that provider, matching the provider's `id` pattern |
| `title` | what the video is about, read by screen readers (the frame's `title`); `null` until someone writes one |
| `start` | seconds from the start, or `null` |

## Add it to the editor

```ts
import { video } from '@writeon/advanced/video'

createEditor({ extensions: [...basic(), advancedSchema(), video()], label: 'Post' })
```

Without options, `video()` allows YouTube and Vimeo. Like `advancedSchema()`, add it from the start (about 4 KB) and use the same array on the server, so stored videos always load.

In the editor:

- **A video shows its real player.** A click on a video that is not selected only selects it (to move it, delete it with `Backspace`, or edit it); while it is selected, the player takes clicks and plays.
- **Paste an address alone into an empty paragraph** (`https://youtu.be/dQw4w9WgXcQ`), and it becomes a video. One `Mod-z` turns it back into the address. An address pasted into text stays a link. `video({ paste: false })` turns this off.
- **Pasted HTML** keeps the players of your providers: Quill's `<iframe class="ql-video">`, an embed copied from YouTube, a `<video>` of a file provider. Any other `<iframe>` is dropped.

## In the default kit

With `video()` in the editor, the kit's `mountAdvanced()` / `<Advanced>` adds everything for videos; there is nothing to turn on. Try it below: press the **Video** button (or type `/video`), paste `https://youtu.be/aqz-KE-bpKQ?t=30` into the link field and press **Insert**. Or paste the same address alone into an empty line. Click the video to select it: a toolbar above it edits or deletes it.

<Demo name="video-kit">

<<< @/snippets/demo-video-kit.ts

</Demo>

- **The Video button** adds a video, or edits the selected one. The dialog asks for the link and a title, and lists the sites a link can be from ("A link from YouTube, Vimeo."). A link that no provider recognises is refused with that list; nothing is inserted.
- **`/video`** opens the same dialog from the keyboard.
- **The toolbar above a selected video** has **Edit video…** and **Delete video**. `Alt-F10` moves to it from the editor, `Escape` comes back.
- **Editing** shows the video's address (its page, from the provider's `watch()`) and its title. Change only the title, and the provider, id and start stay as they are, even for a provider that is `insertable: false`; paste another link to change the video.
- `video: false` leaves all of it out (`mountAdvanced(root, editor, { video: false })`, `<Advanced video={false} />` in React, `<Advanced :video="false" />` in Vue); you can still paste addresses and use the commands below.
- **Texts** come from `messages` (`video`, `videoEdit`, `videoUrl`, `videoUrlHint`, `videoTitle`, `videoTitleHint`, `videoInvalid`, `videoInsert`, `videoSave`, `videoOptions`, `videoDelete`), in English, Uzbek and Russian.

The video UI is a separate file of the kit (about 2.5 KB with its dialog), loaded only when the editor has `video()`. The `<writeon-editor>` element has no videos and does not include it.

## Adding videos from your UI

**A button of your own** needs one command: `insertVideoFromUrl()` inserts the video at the link, or returns `false` when none of your providers recognises it. Try a link that is not a video, too:

<Demo name="video-button">

<<< @/snippets/demo-video-button.ts

</Demo>

The other commands:

<<< @/snippets/video-commands.ts

`insertVideo()` puts the video in place of an empty paragraph (after it in a list item's first line, which must stay a paragraph), or after the paragraph holding the cursor (it never splits text), and leaves the cursor in a paragraph below. It returns `false` for a provider that is not configured, an id that does not fit, a `start` that is not a whole number of seconds, or a title over 500 characters. The title is trimmed; an empty one is stored as `null`.

`videoProviders(editor)` lists the configured providers (`label` is for your menus), and `selectedVideo(editor)` returns the selected video's attributes and position, or `null`.

### A dialog in your own design

`createVideoDialog()` from `@writeon/ui` (`useVideoDialog()` in `@writeon/react` and `@writeon/vue`) is the kit's dialog without its look: the state, the checks and the accessibility (focus kept inside, `Escape`, the error announced, the hints read with the fields). You draw the markup and spread the prop getters on it:

::: code-group

<<< @/snippets/video-dialog-react.tsx [React]

<<< @/snippets/VideoDialog.vue [Vue]

:::

- `providers` in the state lists the labels of the insertable providers, for the hint.
- `apply()` (the form's submit) checks the link with your providers and inserts or updates the video; on a link it does not recognise, it sets `error` and keeps the dialog open.
- `getTitleProps()` is the dialog's heading; the video title's input is `getTitleInputProps()`.
- It needs `video()` in the editor; without it, `available` is `false` and the trigger is disabled.

## YouTube and Vimeo

| Provider | Recognised addresses | Player |
| --- | --- | --- |
| `youtube()` | `youtube.com/watch?v=`, `youtu.be/`, `/embed/`, `/shorts/`, `/live/`, on `www.`, `m.` and `youtube-nocookie.com`; `t=90`, `t=1m30s` or `start=` | `https://www.youtube-nocookie.com/embed/ID` |
| `vimeo()` | `vimeo.com/ID`, `vimeo.com/ID/HASH` (unlisted), `vimeo.com/channels/…/ID`, `player.vimeo.com/video/ID?h=HASH`; `#t=1m5s` | `https://player.vimeo.com/video/ID?dnt=1` |

- `youtube({ noCookie: false })` plays from `www.youtube.com` instead. The default, `youtube-nocookie.com`, sets no cookies until the video is played.
- `vimeo({ doNotTrack: false })` leaves out `dnt=1`, which asks Vimeo not to track the viewer.
- An unlisted Vimeo video's id keeps its hash: `76979871/abcdef1234`.

## Your own providers

`defineVideoProvider()` adds another site's player, or video files on your own server:

<<< @/snippets/video-providers.ts

**Try it.** This editor has three providers: YouTube, Vimeo and "Our videos", files on this site. Below it is what the document stores for its videos: only `provider` and `id` (and the title), never the address.

- Press the **Video** button: the dialog lists all three ("A link from YouTube, Vimeo, Our videos.").
- Paste `/videos/1.mp4`: "Our videos" recognises it, and the document stores `{ "provider": "ours", "id": "1" }`. The player address `/videos/1.mp4` is made by `src()`, in your code.
- Paste `https://youtu.be/aqz-KE-bpKQ`: YouTube recognises it.
- Paste `https://example.com/clip.mp4`: no provider recognises it, so it is refused.

<Demo name="video-providers">

<<< @/snippets/demo-video-providers.ts

</Demo>

| Field | For | Notes |
| --- | --- | --- |
| `name` | stored in documents | letters, digits, `-`, `_`; never rename it (see below) |
| `label` | people | menus, messages, and the title of an untitled video ("Rutube video") |
| `id` | the ids accepted | a `RegExp` anchored with `^…$`, without the `g` or `y` flag; otherwise `defineVideoProvider()` throws |
| `fromUrl(url)` | addresses people paste or type | returns the id, `{ id, start }`, or `null`; it gets the whole text, so anchor your pattern too |
| `embed(id, { start })` | frame players | the player's address; it must start with `https://` |
| `kind: 'file'`, `src(id)`, `poster?(id)` | video files | played by `<video controls>`; `https://…` or a path on your site (`/videos/1.mp4`) |
| `watch?(id, { start })` | Markdown | the video's page; default: the player address |
| `insertable` | turning a provider off | `false`: no longer offered when adding or pasting; stored videos still show |
| `sandbox`, `allow` | the frame | default: scripts, full screen, pop-ups to the provider's site, no navigating your page |

**Rules that keep stored videos working:**

- **Never rename or remove a provider.** `validate()` removes videos of a provider it does not know, so a provider removed from the array removes all its videos the next time a document is saved. To stop offering one, keep it with `insertable: false`.
- **Write `id` strictly.** It is the only check between a document and the address your `embed()` builds: `/^[0-9a-f]{32}$/` is safe, `/^.+$/` would let an id like `x/../../other` change the address.
- **Use one array in the browser and on the server.** A provider only in the editor is a provider `validate()` removes.
- **An address that is not `https://`** (or a path, for files) is refused: the video shows no player, and a warning is logged while you develop.

## On the server

<<< @/snippets/video-server.ts

What `validate()` does with videos:

| In the document | Result |
| --- | --- |
| a configured provider and an id that fits | kept |
| an id that does not fit (`x/../y`, too long) | removed, `invalid-attr` "is not a YouTube id" |
| a provider not in the array | removed, `invalid-attr` then `invalid-content` |
| `start` that is not a whole number of seconds, a title over 500 characters | removed, `invalid-attr` then `invalid-content` |

`toSafeHTML()` and `toHTML()` write:

```html
<div class="writeon-video" data-video-provider="youtube" data-video-id="dQw4w9WgXcQ" data-video-start="30">
  <iframe src="https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?start=30" title="Launch day"
          loading="lazy" sandbox="allow-scripts allow-same-origin allow-presentation allow-popups allow-popups-to-escape-sandbox"
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen=""
          referrerpolicy="strict-origin-when-cross-origin"></iframe>
</div>

<!-- kind: 'file' -->
<div class="writeon-video" data-video-provider="cdn" data-video-id="1042">
  <video src="https://cdn.example.com/videos/1042.mp4" poster="https://cdn.example.com/videos/1042.jpg"
         controls="" preload="metadata" playsinline="" aria-label="Store opening"></video>
</div>
```

A video without a title gets `data-title-missing="true"` on the `<div>` and its provider's name as the frame's title ("YouTube video"), so screen readers still name it; a kit or your own UI can use the attribute to ask for a real title, as images do with `data-alt-missing`. `fromHTML()` reads the provider, id and start back from the `data-video-*` attributes, not from the address.

## Showing videos on your site

**With the stored HTML** (`v-html`, `dangerouslySetInnerHTML`, Blade `{!! !!}` after the sanitizer below), add CSS so the player fills the width:

```css
.article [data-video-provider] { margin: 1.5em 0; }
.article [data-video-provider] :is(iframe, video) {
  display: block; width: 100%; height: auto; aspect-ratio: 16 / 9; border: 0;
}
```

**With the JSON**, render your own component. Call the provider for the address, and check the id again if the JSON may not have been through `validate()`:

::: code-group

<<< @/snippets/video-react.tsx [React]

<<< @/snippets/VideoPlayer.vue [Vue]

:::

## Content Security Policy

Allow the players' hosts in `frame-src`, on the pages with the editor and the pages that show documents:

```
Content-Security-Policy: frame-src https://www.youtube-nocookie.com https://player.vimeo.com;
```

- With `youtube({ noCookie: false })`, allow `https://www.youtube.com` instead.
- Add the host of each of your own frame providers (`https://rutube.ru`).
- For `kind: 'file'`, allow the files' host in `media-src`, and in `img-src` for posters: `media-src https://cdn.example.com; img-src https://cdn.example.com`.

## PHP sanitizer

If your PHP backend stores the HTML, extend the configuration from [Web component](../guide/element#security-sanitize-on-the-server) with videos. The `<iframe src>` is kept only when it is exactly one of your providers' player addresses; `sandbox`, `allow` and `referrerpolicy` are set by the server, whatever the input says:

<<< @/snippets/sanitizer-video.php

Call `writeon_video_sanitizer()->sanitize($html)` instead of `writeon_sanitizer()`. This configuration is tested in Writeon's CI with the HTML `video()` produces and with attacks: frames of other sites, `../` in the path, `javascript:`, `srcdoc`, and a `sandbox` that allows navigating the page.

- **Your own frame providers:** add a pattern to `WRITEON_VIDEO_SOURCES` that matches exactly what your `embed()` returns, anchored with `^…$`.
- **`kind: 'file'`:** also allow `<video>` with its addresses, for example `->allowElement('video', ['src', 'poster', 'controls', 'preload', 'playsinline', 'aria-label'])` and an attribute sanitizer like `WriteonVideoSource` for `video` `src` and `poster`.

## Markdown

Markdown has no players: `toMarkdown()` writes a link to the video's page, `[Launch day](https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=30s)`, or `[YouTube video](…)` without a title.

## Styling in the editor

The editor shows the same `<div class="writeon-video">`, with `ProseMirror-selectednode` while it is selected. The kit's `style.css` has these rules; without it, write your own:

```css
.writeon-video { margin: 1em 0; }
.writeon-video :is(iframe, video) {
  display: block; width: 100%; height: auto; aspect-ratio: 16 / 9; border: 0;
}
.writeon-video.ProseMirror-selectednode {
  outline: 2px solid royalblue;
  outline-offset: 2px;
}
```
