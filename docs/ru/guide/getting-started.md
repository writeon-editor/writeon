---
source: bd6d38a6
---

# Начало работы

::: warning Ранняя стадия разработки
mfsv-rte пока не опубликован в npm. До версии 1.0 API может меняться.
:::

## Установка

```sh
npm install @mfsv-rte/core
# and the adapter for your framework, if you use one
npm install @mfsv-rte/react   # React 18+
npm install @mfsv-rte/vue     # Vue 3.3+
```

Пакеты ProseMirror указаны как peer-зависимости, поэтому в приложении будет по одной копии каждого.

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

- [Основные понятия](./concepts): документы, extension'ы, command'ы и состояние.
- [Сохранение и загрузка](./saving): хранение JSON, преобразование в HTML или Markdown.
- [Безопасность](./security): проверка на сервере перед сохранением или выводом.
