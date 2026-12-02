---
source: 70350f5e
---

# Собственный extension

Extension (расширение) — это фабрика, созданная через `defineExtension()`. Этот пример добавляет mark (метку форматирования) для выделения цветом вместе с command (командой), сочетанием клавиш и правилом ввода в стиле Markdown:

<<< @/snippets/l10n/ru/custom-extension.ts

Из чего состоит extension:

| Поле              | Назначение                                                              |
| ----------------- | ----------------------------------------------------------------------- |
| `name`            | Уникальное имя; два extension'а с одинаковым именем — это ошибка        |
| `nodes`, `marks`  | Спецификации node и mark из ProseMirror, добавляемые в schema           |
| `keymap(ctx)`     | Сочетания клавиш для command'ов (`Mod` — Cmd на Apple, Ctrl в остальных системах) |
| `inputRules(ctx)` | Шаблоны ввода, которые запускают изменения                              |
| `plugins(ctx)`    | Любые плагины ProseMirror                                               |
| `requires`        | Имена extension'ов, которые тоже должны быть подключены                 |
| `priority`        | Чем выше, тем раньше срабатывают keymap'ы и плагины (по умолчанию 100)  |

Помните:

- **Подключите его и на сервере**, иначе `validate()` удалит новый mark как неизвестный.
- Command'ы — это фабрики, возвращающие command, как и встроенные, поэтому `editor.run(toggleHighlight())` и `editor.can(toggleHighlight())` читаются одинаково.
- Extension с node'ами или mark'ами нужно передать в `createEditor()`. `editor.extend()` добавляет только поведение; для этого разделите extension на часть со schema и часть с поведением, как сделано в `@writeon/advanced`.
