---
source: b241a858
---

# Headless UI

`@writeon/ui` содержит поведение и доступность интерфейса редактора, но без разметки и стилей — это headless-подход (логика без внешнего вида). Каждый контроллер:

- хранит своё состояние и сообщает об изменениях (`getState()`, `subscribe()`);
- предоставляет **prop getter'ы** (функции, возвращающие атрибуты: `getRootProps()`, `getItemProps(id)`…) с атрибутами и обработчиками событий для ваших элементов;
- отражает состояние в атрибутах `data-*` (`data-state="on"`, `data-active`), к которым можно привязать стили.

## Обычный JavaScript {#plain-javascript}

`applyProps(element, props)` применяет результат prop getter'а к DOM-элементу; вызывайте его снова после каждого изменения.

<<< @/snippets/l10n/ru/headless-vanilla.ts

## React и Vue

Адаптеры оборачивают каждый контроллер в хук, который возвращает props для фреймворка (`useToolbar`, `useMenu`, `useLinkPopover`, `useTooltip`, `useImageDialog`, `useVideoDialog`, `useBubbleMenu`, `useSuggestionMenu`). Пример с `useVideoDialog()`: [Видео](../recipes/video#a-dialog-in-your-own-design).

::: code-group

<<< @/snippets/l10n/ru/headless-react.tsx [React]

<<< @/snippets/l10n/ru/HeadlessToolbar.vue [Vue]

:::

Чтобы добавить свои props к результату prop getter, используйте `mergeProps()` из `@writeon/react` или собственный `mergeProps()` Vue из `vue`: оба соединяют обработчики событий, а не заменяют их.

## Позиционирование

Контроллеры ничего не позиционируют. Всплывающие элементы, которые следуют за текстом (bubble — панель у выделения, списки подсказок), предоставляют `reference`, совместимый с виртуальными элементами [Floating UI](https://floating-ui.com):

```ts
import { autoUpdate, computePosition, flip, offset, shift } from '@floating-ui/dom'

const stop = autoUpdate(bubble.reference, element, () =>
  computePosition(bubble.reference, element, {
    strategy: 'fixed',
    placement: 'top',
    middleware: [offset(8), flip(), shift({ padding: 8 })],
  }).then(({ x, y }) => Object.assign(element.style, { left: `${x}px`, top: `${y}px` })),
)
```

Полный пример — в разделе [Собственный toolbar](../recipes/custom-toolbar).
