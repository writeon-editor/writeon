---
"@writeon/kit": minor
"@writeon/ui": minor
"@writeon/react": minor
"@writeon/vue": minor
"@writeon/advanced": patch
---

Adding videos from the UI. With `video()` in the editor, the default kit (`mountAdvanced()` / `<Advanced>`) shows a Video button and a `/video` command that open a dialog: a link (YouTube, Vimeo or one of your providers; the dialog lists them and refuses any other link) and a title for screen readers. A toolbar above the selected video edits it (an unchanged link keeps the provider, id and start; a new link changes the video) or deletes it, and `Alt-F10` reaches it from the keyboard. The video UI is a separate file loaded only for editors with `video()`, and the `<writeon-editor>` CDN build leaves it out; `video: false` turns it off.

- `@writeon/ui`: `createVideoDialog()`, the dialog's behaviour and accessibility without markup (focus kept inside, `Escape`, errors announced, hints described), and new messages `video`, `videoEdit`, `videoUrl`, `videoUrlHint`, `videoTitle`, `videoTitleHint`, `videoInvalid`, `videoInsert`, `videoSave`, `videoOptions`, `videoDelete` (en, uz, ru).
- `@writeon/react`, `@writeon/vue`: `useVideoDialog()`.
- `@writeon/advanced`: `insertVideo()` in an empty first line of a list item, which must stay a paragraph, now puts the video after it instead of failing.
