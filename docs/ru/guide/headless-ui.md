---
source: 35e9ea25
---

# Headless UI

`@writeon/ui` содержит поведение и доступность интерфейса редактора, но без разметки и стилей — это headless-подход (логика без внешнего вида). Каждый контроллер:

- хранит своё состояние и сообщает об изменениях (`getState()`, `subscribe()`);
- предоставляет **prop getter'ы** (функции, возвращающие атрибуты: `getRootProps()`, `getItemProps(id)`…) с атрибутами и обработчиками событий для ваших элементов;
- отражает состояние в атрибутах `data-*` (`data-state="on"`, `data-active`), к которым можно привязать стили.

Если вам достаточно внешнего вида [kit по умолчанию](./kit), используйте его: это те же контроллеры с разметкой и CSS. Headless нужен, когда кнопки должны быть вашими.

## Как это работает {#how-it-works}

**Prop getter** — функция, которая возвращает, что поставить на один элемент: `attrs` (ARIA-атрибуты, `tabindex`, `disabled`, `data-state`) и `on` (обработчики событий). Элементы создаёте и оформляете вы; контроллер следит, чтобы их атрибуты были верными.

Попробуйте ниже. Кнопки — обычные `<button>` без собственного кода для ARIA или клавиатуры:

- Нажмите **Жирный** или поставьте курсор в жирный текст: меняются `aria-pressed` и `data-state`.
- Перейдите в панель по `Tab` и нажимайте стрелки: `tabindex="0"` только у одной кнопки, поэтому панель — одна остановка `Tab`.
- **Отменить** остаётся `disabled`, пока нечего отменять.

<Demo name="headless-toolbar">

<<< @/snippets/l10n/ru/demo-headless-toolbar.ts

</Demo>

## Обычный JavaScript {#plain-javascript}

`applyProps(element, props)` применяет результат prop getter'а к DOM-элементу; вызывайте его снова после каждого изменения. Пример выше устроен так:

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
