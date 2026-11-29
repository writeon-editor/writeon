---
source: 4c59ff53
---

# Пакеты

Название каждого пакета ведёт в его [справочник по API](/api/reference). Справочник генерируется из того же JSDoc, который ваш редактор кода показывает при наведении, и доступен только на английском. У каждого публичного subpath (например, `@writeon/core/commands`) есть своя страница.

| Пакет                | Что это                                                                                                                     |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| [`@writeon/core`](/api/core/reference) | `createEditor`, система extension'ов (расширений), preset (готовый набор) `basic()` (`/presets`), command'ы (`/commands`), `debounce`, `migrateDoc` |
| [`@writeon/react`](/api/react/reference) | `useEditor`, `useEditorState`, `<EditorContent>`, хуки для UI                                                               |
| [`@writeon/vue`](/api/vue/reference) | `useEditor`, `useEditorState`, `<EditorContent>`, composables для UI                                                        |
| [`@writeon/ui`](/api/ui/reference) | Headless-контроллеры: toolbar, меню, ссылка, всплывающая подсказка, диалог изображения, bubble, подсказки; локали `uz`, `ru` |
| [`@writeon/kit`](/api/kit/reference) | Kit по умолчанию: `style.css`, `mountToolbar`, `/advanced`, `/react`, `/vue`                                                |
| [`@writeon/advanced`](/api/advanced/reference) | Списки задач, блоки кода, изображения и их загрузка, таблицы, mention'ы; `/schema`                                          |
| [`@writeon/html`](/api/html/reference) | `toHTML`, `fromHTML`, `officePaste`                                                                                         |
| [`@writeon/markdown`](/api/markdown/reference) | `toMarkdown`, `fromMarkdown`, `/paste`                                                                                      |
| [`@writeon/server`](/api/server/reference) | `validate`, `toSafeHTML`                                                                                                    |
