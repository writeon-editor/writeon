---
"@writeon/advanced": minor
"@writeon/markdown": minor
"@writeon/kit": minor
---

Videos: `video({ providers?, paste? })` in the new entry `@writeon/advanced/video` adds a video block that stores `{ provider, id, title, start }`, never a player address. `youtube()` (plays from `youtube-nocookie.com`) and `vimeo()` (with `dnt=1`, unlisted videos) are built in; `defineVideoProvider()` adds your own: another site's player in a frame, or video files on your server (`kind: 'file'`, played by `<video>`). The provider's code makes the address, an `id` must match the provider's anchored pattern (checked by `validate()` and again before a player is shown), and an address that is not `https://` is refused. In the editor a click selects a video and a selected video plays; an address pasted alone into an empty paragraph becomes a video (one `Mod-z` gives the address back); pasted Quill `ql-video` frames and other players of your providers are kept, other frames dropped. Commands: `insertVideo()`, `insertVideoFromUrl()`, `updateVideo()`, `parseVideoUrl()`, `selectedVideo()`, `videoProviders()`. `toMarkdown()` writes a link to the video's page. The kit's `style.css` sizes players at 16:9 and outlines a selected video. Docs: the Videos recipe, with the CSP and a tested PHP sanitizer configuration (`writeon_sanitizer_config()` now returns the base configuration to extend).
