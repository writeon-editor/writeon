# @writeon/element

`<writeon-editor>`: [Writeon](../../README.md) as a web component and form field, for plain HTML,
server-rendered pages (Laravel Blade, Symfony Twig, Django) and any framework.

```html
<link rel="stylesheet" href="/node_modules/@writeon/element/dist/style.css" />
<script type="module">
  import '@writeon/element'
</script>

<form method="post">
  <writeon-editor label="Article text" locale="uz">
    <textarea name="body">{{ $post->body }}</textarea>
  </writeon-editor>
  <button>Save</button>
</form>
```

- **The `<textarea>` is the field** until the element starts, and for good if JavaScript does not
  load: nothing is lost. Its text is never run as HTML while the page loads, so print it escaped
  (`{{ }}` in Blade, not `{!! !!}`).
- **The form submits HTML** (or the document as JSON with `format="json"`). Until the user changes
  the text, it submits the original value unchanged. **Sanitize or validate it on the server**:
  a request can be sent without the editor.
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
