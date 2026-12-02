---
source: d5bbecb8
---

# Что нового

Главное в каждой минорной и мажорной версии, сначала новые. Все изменения, включая исправления, — на странице [Релизы](../releases).

## 1.0

Первый релиз, на который распространяется [обещание стабильности](./stability): дальше API ломает только мажорная версия, а каждая 1.x читает каждый документ, сохранённый начиная с 0.1.0. Переходите с 0.x: [Переход на 1.0](./upgrade-1).

### Одна версия для всех пакетов

Все пакеты `@writeon/*` выходят вместе, с одним номером версии. Устанавливайте одну и ту же версию каждого; `@writeon/kit@1.2.0` работает с `@writeon/core@1.2.0`.

### Один префикс: `writeon-`

Классы, CSS-переменные, data-атрибуты и id используют `writeon-` (`.writeon-root`, `--writeon-color-accent`). HTML, сохранённый 0.x, по-прежнему загружается.

### Обычный текст документа

`editor.getText()` возвращает текст с пустой строкой между блоками, например чтобы посчитать слова:

```ts
const words = editor.getText().split(/\s+/).filter(Boolean).length
```

### Перенос HTML из другого редактора

`inspectHTML()` читает HTML так же, как `fromHTML()`, и перечисляет то, чего документ не сохранит: теги, атрибуты и стили. Запустите его по сохранённому контенту до перехода; весь путь — в рецепте [Перенос существующего HTML](../recipes/existing-html).

```ts
const { doc, dropped } = inspectHTML(row.body, { extensions })
// [{ kind: 'element', name: 'iframe', count: 1, textKept: false }, …]
```

### Выравнивание по ширине

`textAlign()` теперь выравнивает и по ширине: `setTextAlign('justify')`, `Mod-Shift-j` и `text-align: justify` во вставленном или сохранённом HTML.

### Более понятные API

- `editor.extend()` добавляет extension'ы в работающий редактор (раньше `enable()`).
- `activeTextAlign(editor)`, `activeFontFamily(editor)`, `activeTextColor(editor)`, `embedKinds(editor)` и `selectedEmbed(editor)` принимают редактор.
- `HeadingLevel` (от `1` до `6`) типизирует уровни заголовков; `formatMessage()` из `@writeon/ui` заполняет шаблоны сообщений.
- У `<writeon-editor>` есть `disabled`, `readOnly`, `required` и `labels`, как у `<textarea>`, и он предупреждает, если ему дали атрибут `value`, который он не читает.
- Допустимые протоколы ссылок берутся из `link()` в ваших extension'ах, в том числе в `validate()` и `toSafeHTML()`.
