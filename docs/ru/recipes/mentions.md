---
source: 662b1d80
---

# Mention'ы с вашего бэкенда

С kit (готовым набором интерфейса) по умолчанию передайте функцию поиска в `mentions`:

<<< @/snippets/l10n/ru/mentions.ts

- Меню открывается после `@` в начале слова и закрывается по пробелу, Escape или когда совпадений нет.
- При выборе человека вставляется node (узел) mention (упоминание) с `id` и `label`; `id` — это то, что вы храните и потом разрешаете. Оба значения проверяются schema (схемой документа).
- Результаты объявляются экранным дикторам («5 suggestions»), а фокус никогда не покидает редактор.

Mention'ы — это обычные данные в документе. Чтобы уведомить людей, прочитайте node'ы mention из проверенного документа на сервере:

```ts
import type { NodeJSON } from '@mfsv-rte/core'

function mentionedIds(node: NodeJSON, out = new Set<string>()): Set<string> {
  if (node.type === 'mention' && typeof node.attrs?.id === 'string') out.add(node.attrs.id)
  for (const child of node.content ?? []) mentionedIds(child, out)
  return out
}
```

Без kit используйте `createSuggestionMenu(editor, { char: '@', items, label })` из `@mfsv-rte/ui` вместе с `insertMention()` из `@mfsv-rte/advanced`.
