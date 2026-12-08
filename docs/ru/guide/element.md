---
source: 1b135f22
---

# Веб-компонент

`@writeon/element` — редактор в виде HTML-элемента `<writeon-editor>`. Ему не нужны ни фреймворк, ни сборка, поэтому он подходит для страниц, которые рендерит сервер: Laravel Blade, Symfony Twig, Django, Rails, обычный HTML. Внутри `<form>` он работает как `<textarea>`.

## Установка

С CDN, без сборки. Зафиксируйте версию, с которой вы проверяли:

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@writeon/element@1/dist/style.css" />
<script type="module" src="https://cdn.jsdelivr.net/npm/@writeon/element@1/dist/cdn/writeon-editor.js"></script>
```

В файле для CDN есть всё (около 115 КБ в gzip). Со сборщиком (Vite, webpack) установите пакет: он делит ProseMirror и Writeon с остальным приложением:

```sh
npm install @writeon/element
```

```ts
import '@writeon/element/style.css'
import '@writeon/element' // регистрирует <writeon-editor>
```

## В форме

Положите внутрь `<textarea>` с именем и текущим значением:

::: code-group

```blade [Blade]
<form method="post" action="/posts/{{ $post->id }}">
  @csrf
  <writeon-editor label="Текст статьи" locale="ru">
    <textarea name="body" required>{{ $post->body }}</textarea>
  </writeon-editor>
  <button>Сохранить</button>
</form>
```

```twig [Twig]
<form method="post">
  <writeon-editor label="Текст статьи" locale="ru">
    <textarea name="body" required>{{ post.body }}</textarea>
  </writeon-editor>
  <button>Сохранить</button>
</form>
```

```html [HTML]
<form method="post">
  <writeon-editor label="Текст статьи" locale="ru">
    <textarea name="body">&lt;p&gt;Привет&lt;/p&gt;</textarea>
  </writeon-editor>
  <button>Сохранить</button>
</form>
```

:::

Выводите значение **с экранированием** (`{{ }}`, а не `{!! !!}` или `|raw`). Textarea показывает текст и никогда его не выполняет, поэтому сохранённый HTML не может сработать при загрузке страницы.

### Попробуйте {#try-it}

Здесь форма не отправляет данные, а показывает, что отправила бы. В сохранённом значении есть `<b>`, а редактор записывает его как `<strong>`:

- Нажмите **Save**, ничего не меняя: форма отправит исходное значение как есть, с `<b>`.
- Напишите что-нибудь и снова нажмите **Save**: теперь уходит HTML редактора, с `<strong>`.
- Удалите весь текст и нажмите **Save**: `required` остановит форму и скажет почему.
- **Reset** возвращает исходное значение.

<Demo name="element-form">

<<< @/snippets/l10n/ru/demo-element-form.ts

</Demo>

Атрибута `value` нет (если он есть, элемент предупреждает в консоли): поле работает благодаря textarea до запуска JavaScript и без него. Из JavaScript задавайте свойство `value`.

Что элемент делает с textarea:

- **Пока элемент не запустился, а если JavaScript не загрузился — всегда, полем остаётся textarea.** Форма всё равно отправит текст. Если элемент не может запуститься (нет доступного имени, значение не читается), textarea остаётся, а событие `writeon-error` сообщает причину.
- После запуска он берёт у textarea `name`, `required`, `disabled` и `id` (для `<label for>`) и скрывает её.
- **Пока пользователь не изменил текст, форма отправляет исходное значение без изменений**, даже HTML, который редактор не сохранил бы. Открыть и сохранить страницу — не значит переписать старый контент.
- После изменения форма отправляет HTML редактора.

В остальном он тоже ведёт себя как поле формы: `required` блокирует отправку и переводит фокус в редактор (сообщение на языке редактора), сброс формы возвращает исходное значение, а отключённый `<fieldset>` делает его доступным только для чтения и исключает из формы.

## Атрибуты

| Атрибут | Значение |
| --- | --- |
| `label` | Доступное имя. Обязателен, если нет `<label for="…">`, указывающего на `id` textarea. |
| `name` | Имя поля формы. Обычно берётся из textarea. |
| `locale` | `en`, `uz` или `ru` — для тулбара и сообщений. По умолчанию: ближайший атрибут `lang`, затем английский. |
| `placeholder` | Текст, пока поле пустое. |
| `required`, `readonly`, `disabled` | Как у textarea. |
| `format` | `html` (по умолчанию) или `json`: что отправляет форма. |
| `toolbar` | `none` скрывает тулбар. |
| `advanced` | Таблицы, изображения, списки задач, блоки кода, меню `/` и всплывающая панель форматирования. Загружаются по необходимости. |
| `upload-url` | Вместе с `advanced`: изображения загружаются `POST`-запросом (поле `file`) на этот адрес, который отвечает `{ "url": "…" }`. |

Таблицы, изображения и списки задач в сохранённом HTML сохраняются и без `advanced`; атрибут только добавляет инструменты для их создания и правки.

## JavaScript

```ts
const field = document.querySelector('writeon-editor')

field.value // текущий HTML (или JSON при format="json")
field.value = '<p>Новый текст</p>'
field.editor // полноценный Editor: команды, состояние, getJSON()
field.upload = myUploadFunction // вместо upload-url, например чтобы добавить заголовки

field.addEventListener('input', () => {}) // при каждом изменении
field.addEventListener('change', () => {}) // при уходе из поля после изменения
```

Для загрузки, которой нужен CSRF-заголовок (Laravel), задайте `upload` через `fetchUploader({ url, headers })` из `@writeon/advanced`; см. [Загрузка изображений](../recipes/upload-s3).

## Безопасность: очищайте на сервере

Форма отправляет HTML, и **кто угодно может отправить на ваш сервер любой HTML** без редактора. Очищайте его перед сохранением списком разрешённого (allowlist) — ровно того, что выдаёт редактор.

В PHP, с [symfony/html-sanitizer](https://symfony.com/doc/current/html_sanitizer.html) (работает и в Laravel):

<<< @/snippets/l10n/ru/sanitizer.php

Перед сохранением поля вызовите `writeon_sanitizer()->sanitize($request->input('body'))`. `writeon_sanitizer_config()` возвращает конфигурацию, чтобы её расширить: [Видео](../recipes/video#php-санитаизер) так добавляет плееры YouTube и Vimeo.

Эта конфигурация проверена тестами на выводе редактора и на распространённых атаках.

Затем выводите сохранённое, очищенное значение как HTML (`{!! $post->body !!}`) внутри элемента с вашими стилями контента. Флажок пункта списка задач не сохраняется (`<input>` в контенте опасен); вместо этого оформите в CSS `li[data-checked="true"]`.

С бэкендом на Node.js отправляйте `format="json"` и используйте `validate()` и `toSafeHTML()` из `@writeon/server`, как описано в разделе [Безопасность](./security).

## Livewire, Turbo и другие инструменты, обновляющие DOM

- **Livewire:** добавьте `wire:ignore` к элементу (или обёртке), чтобы Livewire не заменял DOM редактора при каждом обновлении. Значение читайте из формы или через `field.value`.
- **Turbo / Hotwire:** работает как есть. Страница, восстановленная из кэша Turbo, открывается с последним отредактированным текстом.
- **htmx:** при замене элемента запускается новый редактор со значением из его textarea.

## Ограничения

Элемент — это редактор с kit по умолчанию. Для упоминаний, своих блоков, шрифтов и цветов атрибутов нет: используйте `field.editor` или npm-пакеты напрямую с [вашим фреймворком](./frameworks).
