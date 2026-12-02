---
source: 4c5296e6
---

# Начало работы

::: warning Кандидат в релиз
Эти страницы описывают 1.0, сейчас это кандидат в релиз (release candidate). Устанавливайте его с тегом `rc` (`npm install @writeon/core@rc`); без него установится 0.x. Переходите с 0.x: [Переход на 1.0](./upgrade-1).
:::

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

## Стили

Ядро не содержит стилей. ProseMirror нужно одно правило, чтобы пробелы и переносы строк отображались правильно:

```css
.ProseMirror {
  white-space: pre-wrap;
  word-wrap: break-word;
}
```

Или используйте [kit по умолчанию](./kit) (готовый набор интерфейса): toolbar с поддержкой тем и стили содержимого в одном CSS-файле.

## Что дальше

- [Другие фреймворки](./frameworks): Svelte, Angular, Solid, Lit и остальные.
- [Веб-компонент](./element): `<writeon-editor>` для форм на Blade, Twig и обычном HTML, без сборки.
- [Основные понятия](./concepts): документы, extension'ы, command'ы и состояние.
- [Сохранение и загрузка](./saving): хранение JSON, преобразование в HTML или Markdown.
- [Безопасность](./security): проверка на сервере перед сохранением или выводом.
