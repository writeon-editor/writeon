---
description: "Behaviour and accessibility without markup: controllers with state and prop getters for your own UI."
---

# Headless UI

`@writeon/ui` has the behaviour and accessibility of an editor UI, without any markup or styles. Each controller:

- keeps its state and tells you when it changes (`getState()`, `subscribe()`);
- gives **prop getters** (`getRootProps()`, `getItemProps(id)`…) with the attributes and event handlers to put on your elements;
- exposes state as `data-*` attributes (`data-state="on"`, `data-active`) to style against.

## Plain JavaScript

`applyProps(element, props)` applies prop getter output to a DOM element; call it again after each change.

<<< @/snippets/headless-vanilla.ts

## React and Vue

The adapters wrap each controller in a hook that returns framework props (`useToolbar`, `useMenu`, `useLinkPopover`, `useTooltip`, `useImageDialog`, `useVideoDialog`, `useBubbleMenu`, `useSuggestionMenu`). An example with `useVideoDialog()`: [Videos](../recipes/video#a-dialog-in-your-own-design).

::: code-group

<<< @/snippets/headless-react.tsx [React]

<<< @/snippets/HeadlessToolbar.vue [Vue]

:::

To add your own props to a prop getter's output, use `mergeProps()` from `@writeon/react`, or Vue's own `mergeProps()` from `vue`: both chain event handlers instead of replacing them.

## Positioning

Controllers never position anything. Popups that follow the text (bubble, suggestion lists) expose a `reference` compatible with [Floating UI](https://floating-ui.com)'s virtual elements:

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

See [Your own toolbar](../recipes/custom-toolbar) for a complete example.
