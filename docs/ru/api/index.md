---
source: 5656f506
---

# Пакеты

Сгенерированный справочник по API появится следующим. А пока у каждой публичной функции и типа есть JSDoc с примерами, которые ваш редактор кода показывает при наведении.

| Пакет                | Что это                                                                                                                     |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `@mfsv-rte/core`     | `createEditor`, система extension'ов (расширений), preset (готовый набор) `basic()` (`/presets`), command'ы (`/commands`), `debounce`, `migrateDoc` |
| `@mfsv-rte/react`    | `useEditor`, `useEditorState`, `<EditorContent>`, хуки для UI                                                               |
| `@mfsv-rte/vue`      | `useEditor`, `useEditorState`, `<EditorContent>`, composables для UI                                                        |
| `@mfsv-rte/ui`       | Headless-контроллеры: toolbar, меню, ссылка, всплывающая подсказка, диалог изображения, bubble, подсказки; локали `uz`, `ru` |
| `@mfsv-rte/kit`      | Kit по умолчанию: `style.css`, `mountToolbar`, `/advanced`, `/react`, `/vue`                                                |
| `@mfsv-rte/advanced` | Списки задач, блоки кода, изображения и их загрузка, таблицы, mention'ы; `/schema`                                          |
| `@mfsv-rte/html`     | `toHTML`, `fromHTML`, `officePaste`                                                                                         |
| `@mfsv-rte/markdown` | `toMarkdown`, `fromMarkdown`, `/paste`                                                                                      |
| `@mfsv-rte/server`   | `validate`, `toSafeHTML`                                                                                                    |
