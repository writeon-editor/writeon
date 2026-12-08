---
description: "<writeon-editor>: the editor as a form field for plain HTML, Laravel Blade, Symfony Twig and Django, from npm or a CDN."
---

# Web component

`@writeon/element` is the editor as an HTML element, `<writeon-editor>`. It needs no framework and no build step, so it fits server-rendered pages: Laravel Blade, Symfony Twig, Django, Rails, plain HTML. It works inside a `<form>` like a `<textarea>`.

## Install

From a CDN, with no build step. Pin the version you tested with:

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@writeon/element@1/dist/style.css" />
<script type="module" src="https://cdn.jsdelivr.net/npm/@writeon/element@1/dist/cdn/writeon-editor.js"></script>
```

The CDN file has everything in it (about 115 KB gzipped). With a bundler (Vite, webpack), install the package instead; it shares ProseMirror and Writeon with the rest of your app:

```sh
npm install @writeon/element
```

```ts
import '@writeon/element/style.css'
import '@writeon/element' // registers <writeon-editor>
```

## Use it in a form

Put a `<textarea>` inside, with the name and the current value:

::: code-group

```blade [Blade]
<form method="post" action="/posts/{{ $post->id }}">
  @csrf
  <writeon-editor label="Article text" locale="uz">
    <textarea name="body" required>{{ $post->body }}</textarea>
  </writeon-editor>
  <button>Save</button>
</form>
```

```twig [Twig]
<form method="post">
  <writeon-editor label="Article text">
    <textarea name="body" required>{{ post.body }}</textarea>
  </writeon-editor>
  <button>Save</button>
</form>
```

```html [HTML]
<form method="post">
  <writeon-editor label="Article text">
    <textarea name="body">&lt;p&gt;Hello&lt;/p&gt;</textarea>
  </writeon-editor>
  <button>Save</button>
</form>
```

:::

Print the value **escaped** (`{{ }}`, not `{!! !!}` or `|raw`). A textarea shows text, never runs it, so stored HTML cannot run while the page loads.

### Try it {#try-it}

Here the form shows what it would send instead of posting it. The stored value has `<b>`, which the editor writes as `<strong>`:

- Press **Save** before you change anything: the form sends the original value as it was, with `<b>`.
- Type something and press **Save** again: now it sends the editor's HTML, with `<strong>`.
- Delete all the text and press **Save**: `required` stops the form and says why.
- **Reset** brings the original value back.

<Demo name="element-form">

<<< @/snippets/demo-element-form.ts

</Demo>

There is no `value` attribute (the element warns in the console if it finds one): the textarea is what keeps the field working before and without JavaScript. From JavaScript, set the `value` property.

What the element does with the textarea:

- **Until the element starts, and if JavaScript does not load, the textarea is the field.** The form still sends the text. If the element cannot start (no accessible name, a value it cannot read), the textarea stays and a `writeon-error` event says why.
- Once it starts, it takes the textarea's `name`, `required`, `disabled` and `id` (for `<label for>`), and hides it.
- **Until the user changes the text, the form sends the original value unchanged**, even HTML the editor would not keep. Opening and saving a page never rewrites old content.
- After a change, the form sends the editor's HTML.

It also behaves like a form field in the other ways: `required` blocks the submit and focuses the editor (the message is in the editor's language), a form reset brings back the original value, and a disabled `<fieldset>` makes it read-only and leaves it out of the form.

## Attributes

| Attribute | Meaning |
| --- | --- |
| `label` | The accessible name. Required, unless a `<label for="…">` points at the textarea's `id`. |
| `name` | The form field name. Usually taken from the textarea. |
| `locale` | `en`, `uz` or `ru`, for the toolbar and messages. Default: the nearest `lang` attribute, then English. |
| `placeholder` | Text shown while empty. |
| `required`, `readonly`, `disabled` | As on a textarea. |
| `format` | `html` (default) or `json`: what the form sends. |
| `toolbar` | `none` hides the toolbar. |
| `advanced` | Tables, images, task lists, code blocks, the `/` menu and the formatting bubble. Loaded when needed. |
| `upload-url` | With `advanced`: images are uploaded with a `POST` (field `file`) to this address, which answers `{ "url": "…" }`. |

Tables, images and task lists in stored HTML are kept even without `advanced`; the attribute only adds the tools to create and edit them.

## JavaScript

```ts
const field = document.querySelector('writeon-editor')

field.value // the current HTML (or JSON with format="json")
field.value = '<p>New text</p>'
field.editor // the full Editor: commands, state, getJSON()
field.upload = myUploadFunction // instead of upload-url, e.g. to add headers

field.addEventListener('input', () => {}) // every change
field.addEventListener('change', () => {}) // on leaving, after a change
```

For an upload that needs a CSRF header (Laravel), set `upload` with `fetchUploader({ url, headers })` from `@writeon/advanced`; see [Image uploads](../recipes/upload-s3).

## Security: sanitize on the server

The form sends HTML, and **anyone can send any HTML** to your server without the editor. Sanitize it before you store it, with an allowlist of exactly what the editor produces.

In PHP, with [symfony/html-sanitizer](https://symfony.com/doc/current/html_sanitizer.html) (works in Laravel too):

<<< @/snippets/sanitizer.php

Call `writeon_sanitizer()->sanitize($request->input('body'))` before you store the field. `writeon_sanitizer_config()` returns the configuration, to extend it: [Videos](../recipes/video#php-sanitizer) adds YouTube and Vimeo players this way.

This configuration is tested against the editor's output and against common attacks.

Then print the stored, sanitized value as HTML (`{!! $post->body !!}`) inside an element with your content styles. The checkbox of a task list item is not kept (an `<input>` in content is a risk); style `li[data-checked="true"]` in your CSS instead.

With a Node.js backend, send `format="json"` and use `validate()` and `toSafeHTML()` from `@writeon/server`, as described in [Security](./security).

## Livewire, Turbo and other DOM updaters

- **Livewire:** add `wire:ignore` to the element (or a wrapper), so Livewire does not replace the editor's DOM on every update. Read the value from the form, or with `field.value`.
- **Turbo / Hotwire:** works as is. A page restored from Turbo's cache starts with the last edited text.
- **htmx:** swapping the element out and in starts a new editor with the value of its textarea.

## Limits

The element is the editor with the default kit. Mentions, custom blocks, fonts and colours have no attributes: use `field.editor`, or the npm packages directly with [your framework](./frameworks).
