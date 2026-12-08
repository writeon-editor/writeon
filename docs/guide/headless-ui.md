---
description: "Behaviour and accessibility without markup: controllers with state and prop getters for your own UI."
---

# Headless UI

`@writeon/ui` has the behaviour and accessibility of an editor UI, without any markup or styles. Each controller:

- keeps its state and tells you when it changes (`getState()`, `subscribe()`);
- gives **prop getters** (`getRootProps()`, `getItemProps(id)`…) with the attributes and event handlers to put on your elements;
- exposes state as `data-*` attributes (`data-state="on"`, `data-active`) to style against.

If the look of the [default kit](./kit) is enough for you, use it: it is these controllers with markup and CSS. Headless is for when the buttons must be your own.

## How it works

A **prop getter** is a function that returns what to put on one element: `attrs` (ARIA attributes, `tabindex`, `disabled`, `data-state`) and `on` (event handlers). You create the elements and style them; the controller keeps their attributes right.

Try it below. The buttons are plain `<button>`s with no code of their own for ARIA or the keyboard:

- Press **Bold**, or put the cursor in bold text: `aria-pressed` and `data-state` change.
- `Tab` into the toolbar, then use the arrow keys: only one button has `tabindex="0"`, so the toolbar is one `Tab` stop.
- **Undo** is `disabled` until there is something to undo.

<Demo name="headless-toolbar">

<<< @/snippets/demo-headless-toolbar.ts

</Demo>

## Plain JavaScript

`applyProps(element, props)` applies prop getter output to a DOM element; call it again after each change. The example above is built like this:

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
