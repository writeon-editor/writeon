---
source: 24c5154f
---

# Переход на 1.0

1.0 — первый релиз, на который распространяется [обещание стабильности](./stability). При переходе с 0.x вы меняете некоторые имена в коде и CSS. **Сохранённым документам ничего не нужно:** 1.0 читает каждый документ и каждое HTML-значение, которые сохранила 0.x.

## Префикс `rte-` теперь `writeon-`

До того как проект назвали Writeon, его CSS использовал префикс `rte-`. Теперь каждый класс, CSS-переменная, data-атрибут и генерируемый id используют `writeon-`:

| 0.x | 1.0 |
| --- | --- |
| `.rte-root`, `.rte-content`, `.rte-toolbar`, … | `.writeon-root`, `.writeon-content`, `.writeon-toolbar`, … |
| `--rte-color-accent`, `--rte-radius`, … | `--writeon-color-accent`, `--writeon-radius`, … |
| `data-rte-item`, `data-rte-upload` | `data-writeon-item`, `data-writeon-upload` |
| `--rte-upload-progress` | `--writeon-upload-progress` |
| `class="rte-embed"` в выводе `toHTML()` | `class="writeon-embed"` |

Найдите, что поменять в проекте:

```sh
grep -rnE -- "rte-" src/
```

В большинстве проектов достаточно заменить `rte-` на `writeon-` в стилях и шаблонах. Для своих блоков выбирайте `[data-embed]` вместо класса: этот атрибут не менялся и есть в HTML любой версии.

## Переименованные API

| 0.x | 1.0 |
| --- | --- |
| `editor.enable(…)` | `editor.extend(…)` |
| `format()` из `@writeon/ui` | `formatMessage()` |
| `textAlignmentAt(editor.pm.state)` | `activeTextAlign(editor)` |
| `activeFontFamily(editor.pm.state)`, `activeTextColor(…)`, `embedKinds(…)`, `selectedEmbed(…)` | те же функции с `editor` |
| `toolbar.state.active` из React `useToolbar()` | `toolbar.active` (а также `enabled`, `focusId`) |

После обновления TypeScript укажет на каждое из них. `enable()` и `format()` предупреждали в консоли начиная с 0.3.

## Что проверить в поведении

- `validate()`, `toHTML()` и `toSafeHTML()` берут допустимые протоколы ссылок из `link()` в ваших extension. Если вы передавали `urls.protocols` только чтобы их повторить, это можно убрать.
- `setHeading()`, `toggleHeading()` и `heading({ levels })` принимают в типах от `1` до `6`.
- `@writeon/advanced/embed` [экспериментальный](./stability#что-не-покрывает): его API может измениться в минорном релизе; сохранённые блоки продолжают загружаться.

## Сохранённые документы

Ничего делать не нужно. JSON-документы остаются со `schemaVersion: 1`, а HTML, сохранённый формой с `<writeon-editor>`, читается обратно в тот же документ (в том числе со старыми классами `rte-embed`). Тест проверяет это на документах, созданных опубликованными релизами 0.x.
