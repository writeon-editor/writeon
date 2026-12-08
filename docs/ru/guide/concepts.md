---
source: 95139347
---

# Основные понятия

## Документ — это JSON

Содержимое редактора — значение типа `DocJSON`: дерево **node'ов** и **mark'ов**.

- **Node** (узел) — часть структуры документа: сам документ, абзац, заголовок, список, пункт списка, кусок текста. Node'ы хранят другие node'ы в `content`.
- **Mark** (метка) — форматирование куска текста: полужирный, курсив, ссылка. Она указывается в `marks` текста.

```json
{
  "type": "doc",
  "schemaVersion": 1,
  "content": [
    {
      "type": "paragraph",
      "content": [
        {
          "type": "text",
          "text": "Hello",
          "marks": [
            {
              "type": "bold"
            }
          ]
        }
      ]
    }
  ]
}
```

Печатайте в редакторе ниже, сделайте слово полужирным или начните список и смотрите, как меняется JSON:

<Demo name="document-json">

<<< @/snippets/l10n/ru/demo-document-json.ts

</Demo>

- **Храните именно этот JSON.** Он не теряет данных и не зависит от браузера. HTML и Markdown получаются из него (см. [Сохранение и загрузка](./saving)).
- `schemaVersion` — версия самого формата. Когда она меняется, `migrateDoc()` (вызывается автоматически при загрузке) обновляет старые документы.

## Extension'ы определяют, что может содержать документ

Extension (расширение) добавляет в schema (схему документа) типы node и mark, а также поведение: сочетания клавиш, правила ввода (сокращения в стиле Markdown, например `## `) и плагины ProseMirror. Preset'ы (готовые наборы) — это просто массивы extension'ов:

```ts
import { basic } from '@writeon/core/presets'

basic() // everything
basic({ strike: false }) // without strikethrough
basic({ heading: { levels: [2, 3] } }) // only H2 and H3
basic({ link: { protocols: ['https'] } }) // https links only
```

Содержимое, которое schema не допускает, отбрасывается при загрузке или вставке документа. На сервере используйте **те же extension'ы** (см. [Безопасность](./security)).

Как написать свой, читайте в разделе [Собственный extension](../recipes/custom-extension).

## Command'ы изменяют документ

Command (команда) — одно действие с документом: сделать выделение полужирным, превратить абзац в заголовок, отменить. Command'ы — это **фабрики**: `toggleBold()` возвращает command, который вы передаёте в `editor.run()`. Если command нельзя применить (например, Undo, когда отменять нечего), `editor.run()` возвращает `false`. Command'ы находятся в `@writeon/core/commands` и в пакетах, добавляющих возможности.

<<< @/snippets/l10n/ru/commands.ts

## Состояние для интерфейса

`editor.getSnapshot()` возвращает неизменяемый объект (snapshot, снимок состояния) с тем, что обычно нужно интерфейсу: активные mark'и, текущий блок, выделение, `canUndo`, `focused`, `editable`, `empty`. `editor.subscribe()` вызывает ваш обработчик при изменениях (с группировкой по микрозадачам).

В React `useEditorState(editor, selector)` перерисовывает компонент, только когда меняется выбранное значение; во Vue он возвращает ref.

`editor.getText()` возвращает документ как обычный текст, с пустой строкой между блоками, например чтобы посчитать слова:

```ts
const words = useEditorState(
  editor,
  () => editor.getText().split(/\s+/).filter(Boolean).length,
)
```

Command'ы и состояние вместе дают toolbar. Ниже каждая кнопка выполняет command; после каждого изменения кнопки заново читают состояние: `aria-pressed` из `isActive()`, `disabled` из `can()`, а строка под редактором — из `getSnapshot()` и `getText()`.

<Demo name="commands">

<<< @/snippets/l10n/ru/demo-commands.ts

</Demo>

[Headless UI](./headless-ui) делает это за вас (и переход между кнопками с клавиатуры), а [kit по умолчанию](./kit) добавляет ещё и разметку со стилями.

## Жизненный цикл

- `createEditor({ element })` монтирует редактор сразу; без `element` вызовите `editor.mount(el)` позже. Документ и история сохраняются после `unmount()` и `mount()`.
- `editor.destroy()` освобождает все ресурсы. Адаптеры для React и Vue делают это за вас.
- `editor.pm` даёт прямой доступ к ProseMirror. Это **нестабильный API**: он может измениться в любом минорном релизе.
