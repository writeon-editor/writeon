---
source: 04fc122f
---

# Начало работы

::: tip Переходите с 0.x?
См. [Переход на 1.0](./upgrade-1). Что может менять версия — на странице [Стабильность](./stability).
:::

## Какие пакеты нужны {#which-packages-you-need}

Начните с `@writeon/core`; остальные добавляйте, когда понадобится то, что они дают.

| Пакет               | Что даёт                                                           | Когда                                   |
| ------------------- | ------------------------------------------------------------------ | --------------------------------------- |
| `@writeon/core`     | Сам редактор: текст, заголовки, списки, ссылки, отмена             | Всегда                                  |
| `@writeon/react`, `@writeon/vue` | `useEditor()` и `<EditorContent>` для ваших компонентов | В приложении на React или Vue        |
| `@writeon/kit`      | Готовые toolbar, меню и стили                                      | Если не хотите делать интерфейс сами ([Kit по умолчанию](./kit)) |
| `@writeon/advanced` | Списки задач, блоки кода, изображения, таблицы, упоминания, видео  | Когда они нужны ([Basic и advanced](./basic-and-advanced)) |
| `@writeon/html`, `@writeon/markdown` | Перевод документа в HTML или Markdown и обратно | Чтобы показать или импортировать содержимое ([Сохранение и загрузка](./saving)) |
| `@writeon/server`   | Проверка и очистка документов, пришедших из браузера               | На вашем сервере ([Безопасность](./security)) |

Нет сборки (Blade, Twig, обычный HTML)? Тогда используйте [веб-компонент](./element) с CDN.

## Установка

::: code-group

```sh [npm]
npm install @writeon/core
# и адаптер для вашего фреймворка, если он нужен
npm install @writeon/react   # React 18+
npm install @writeon/vue     # Vue 3.3+
```

```sh [pnpm]
pnpm add @writeon/core
# и адаптер для вашего фреймворка, если он нужен
pnpm add @writeon/react   # React 18+
pnpm add @writeon/vue     # Vue 3.3+
```

```sh [yarn]
# Yarn не устанавливает peer dependencies: перечислите их
yarn add @writeon/core prosemirror-commands prosemirror-history prosemirror-inputrules \
  prosemirror-keymap prosemirror-model prosemirror-schema-list \
  prosemirror-state prosemirror-transform prosemirror-view
# и адаптер для вашего фреймворка, если он нужен
yarn add @writeon/react   # React 18+
yarn add @writeon/vue     # Vue 3.3+
```

```sh [bun]
bun add @writeon/core
# и адаптер для вашего фреймворка, если он нужен
bun add @writeon/react   # React 18+
bun add @writeon/vue     # Vue 3.3+
```

:::

Пакеты ProseMirror указаны как peer-зависимости, поэтому в приложении будет по одной копии каждого. npm (7+), pnpm и bun устанавливают их сами; с Yarn добавьте их вручную, как показано выше.

## Первый редактор

Редактор собирается из **extension'ов** (расширений). `basic()` даёт абзацы, заголовки, полужирный, курсив, подчёркивание, зачёркивание, моноширинный код в строке, ссылки, списки, цитаты, переносы строк и отмену/повтор.

Каждому редактору нужен **label**: доступное имя, которое экранные дикторы объявляют для редактируемой области.

::: code-group

<<< @/snippets/l10n/ru/quickstart-vanilla.ts [Vanilla]

<<< @/snippets/l10n/ru/quickstart-react.tsx [React]

<<< @/snippets/l10n/ru/QuickstartVue.vue [Vue]

:::

`onChange` выше выводит документ в консоль как JSON: именно его вы сохраняете (см. [Сохранение и загрузка](./saving)).

### Попробуйте {#try-it}

Вот этот же редактор в работе. В ядре **нет toolbar**: оно даёт редактирование, а кнопки ваши (здесь одна кнопка **Bold**) или [kit по умолчанию](./kit). Попробуйте:

- `## ` в начале строки — заголовок, `- ` — список, `1. ` — нумерованный список, `> ` — цитата;
- `**полужирный**` или `*курсив*` прямо при наборе;
- выделите текст и нажмите **Bold** или `Ctrl+B` (`⌘B` на Mac);
- `Ctrl+Z` (`⌘Z`) отменяет, `Ctrl+Shift+Z` (`⌘⇧Z`) возвращает.

<Demo name="first-editor">

<<< @/snippets/l10n/ru/demo-first-editor.ts

</Demo>

Пример берёт стили текста из CSS kit'а; без CSS редактор работает, но выглядит как простой текст (см. [Стили](#стили)).

## Стили

Ядро не содержит стилей. ProseMirror нужно одно правило, чтобы пробелы и переносы строк отображались правильно:

```css
.ProseMirror {
  white-space: pre-wrap;
  word-wrap: break-word;
}
```

`placeholder` тоже виден только с CSS. Пустой первый абзац получает `data-placeholder` с его текстом:

```css
.ProseMirror > [data-empty]::before {
  content: attr(data-placeholder);
  float: left;
  height: 0;
  color: #6b7280;
  pointer-events: none;
}
```

Заголовки, списки и цитаты берут стили вашего сайта для `h2`, `ul`, `blockquote` и т. д. внутри `.ProseMirror`. Или используйте CSS [kit по умолчанию](./kit) (готовый набор интерфейса): toolbar с поддержкой тем и стили содержимого в одном файле; стили содержимого работают и без его toolbar, как в примере выше (`import '@writeon/kit/style.css'` и классы `writeon-root` и `writeon-content`).

## Что дальше

- [Другие фреймворки](./frameworks): Svelte, Angular, Solid, Lit и остальные.
- [Веб-компонент](./element): `<writeon-editor>` для форм на Blade, Twig и обычном HTML, без сборки.
- [Основные понятия](./concepts): документы, extension'ы, command'ы и состояние.
- [Сохранение и загрузка](./saving): хранение JSON, преобразование в HTML или Markdown.
- [Безопасность](./security): проверка на сервере перед сохранением или выводом.
