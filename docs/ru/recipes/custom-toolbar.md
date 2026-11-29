---
source: 5ff4452c
---

# Собственный toolbar

Kit (готовый набор интерфейса) необязателен. С `@mfsv-rte/ui` вы сохраняете поддержку клавиатуры и ARIA, а разметку пишете сами — например, на Tailwind:

<<< @/snippets/l10n/ru/headless-react.tsx

Что даёт `getItemProps()`: `type="button"`, `aria-label`, `aria-pressed` для переключателей, `aria-keyshortcuts`, `disabled`, когда command (команду) здесь выполнить нельзя, перемещаемый (roving) `tabindex` и обработчики, которые сохраняют выделение в редакторе при нажатии кнопки.

Чтобы включить в навигацию стрелками что-то кроме кнопки command'а (кнопку ссылки, кнопку меню), используйте `getCustomItemProps(id, props)`.

Для обычного JavaScript см. [Headless UI](../guide/headless-ui#plain-javascript).
