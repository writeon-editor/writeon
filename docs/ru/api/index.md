---
source: 58abd779
---

# Пакеты

Название каждого пакета ведёт в его [справочник по API](/api/reference). Справочник генерируется из того же JSDoc, который ваш редактор кода показывает при наведении, и доступен только на английском. У каждого публичного subpath (например, `@mfsv-rte/core/commands`) есть своя страница.

| Пакет                | Что это                                                                                                                     |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| [`@mfsv-rte/core`](/api/core/reference) | `createEditor`, система extension'ов (расширений), preset (готовый набор) `basic()` (`/presets`), command'ы (`/commands`), `debounce`, `migrateDoc` |
| [`@mfsv-rte/react`](/api/react/reference) | `useEditor`, `useEditorState`, `<EditorContent>`, хуки для UI                                                               |
| [`@mfsv-rte/vue`](/api/vue/reference) | `useEditor`, `useEditorState`, `<EditorContent>`, composables для UI                                                        |
| [`@mfsv-rte/ui`](/api/ui/reference) | Headless-контроллеры: toolbar, меню, ссылка, всплывающая подсказка, диалог изображения, bubble, подсказки; локали `uz`, `ru` |
| [`@mfsv-rte/kit`](/api/kit/reference) | Kit по умолчанию: `style.css`, `mountToolbar`, `/advanced`, `/react`, `/vue`                                                |
| [`@mfsv-rte/advanced`](/api/advanced/reference) | Списки задач, блоки кода, изображения и их загрузка, таблицы, mention'ы; `/schema`                                          |
| [`@mfsv-rte/html`](/api/html/reference) | `toHTML`, `fromHTML`, `officePaste`                                                                                         |
| [`@mfsv-rte/markdown`](/api/markdown/reference) | `toMarkdown`, `fromMarkdown`, `/paste`                                                                                      |
| [`@mfsv-rte/server`](/api/server/reference) | `validate`, `toSafeHTML`                                                                                                    |
