# @writeon/element

`<writeon-editor>`: [Writeon](../../README.md) as a web component and form field, for plain HTML,
server-rendered pages (Laravel Blade, Symfony Twig, Django) and any framework.

```html
<!-- From a CDN, no build step (or `import '@writeon/element'` with a bundler) -->
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@writeon/element@1.0.0-rc.0/dist/style.css" />
<script type="module" src="https://cdn.jsdelivr.net/npm/@writeon/element@1.0.0-rc.0/dist/cdn/writeon-editor.js"></script>

<form method="post">
  <writeon-editor label="Article text" locale="uz">
    <textarea name="body">{{ $post->body }}</textarea>
  </writeon-editor>
  <button>Save</button>
</form>
```

- **The `<textarea>` is the field** until the element starts, and for good if JavaScript does not
  load: nothing is lost. Its text is never run as HTML while the page loads, so print it escaped
  (`{{ }}` in Blade, not `{!! !!}`). It stays in the element, hidden and out of the form, holding
  the current value, so a copied page (Turbo's cache) starts with the edited text.
- **The form submits HTML** (or the document as JSON with `format="json"`). Until the user changes
  the text, it submits the original value unchanged. **Sanitize or validate it on the server**:
  a request can be sent without the editor. The guide has a tested `symfony/html-sanitizer`
  configuration for PHP.
- Works with `required`, form reset, `disabled` fieldsets and `<label for>`; fires `input` and
  `change` like a textarea.
- Attributes: `label`, `name`, `placeholder`, `locale` (`en`, `uz`, `ru`), `readonly`, `required`,
  `format`, `toolbar="none"`, `advanced` (tables, images, slash menu; loaded on demand),
  `upload-url`.
- JavaScript: `element.editor` is the full `Editor`; `element.value` reads and writes the value.

## Documentation

- Guide, recipes and API reference: the Writeon documentation site.
- **For AI coding assistants:** the whole documentation for this version is installed with
  `@writeon/core`, in `node_modules/@writeon/core/llms-full.txt` (index: `llms.txt` next to it).
