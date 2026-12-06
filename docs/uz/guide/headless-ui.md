---
source: b241a858
---

# Headless UI

`@writeon/ui`'da muharrir UI'sining xatti-harakati va qulaylik (accessibility) qismi bor, lekin hech qanday markup yoki still yo'q (headless — ko'rinishsiz). Har bir controller:

- o'z holatini saqlaydi va u o'zgarganda sizga xabar beradi (`getState()`, `subscribe()`);
- elementlaringizga qo'yiladigan atributlar va hodisa ishlovchilarini qaytaradigan **prop getter**'larni (`getRootProps()`, `getItemProps(id)`…) beradi;
- holatni stillash uchun `data-*` atributlari (`data-state="on"`, `data-active`) orqali ko'rsatadi.

## Oddiy JavaScript {#plain-javascript}

`applyProps(element, props)` prop getter natijasini DOM elementiga qo'llaydi; har bir o'zgarishdan keyin uni qayta chaqiring.

<<< @/snippets/l10n/uz/headless-vanilla.ts

## React va Vue

Adapterlar har bir controller'ni framework props qaytaradigan hook'ga o'raydi (`useToolbar`, `useMenu`, `useLinkPopover`, `useTooltip`, `useImageDialog`, `useVideoDialog`, `useBubbleMenu`, `useSuggestionMenu`). `useVideoDialog()` bilan misol: [Videolar](../recipes/video#a-dialog-in-your-own-design).

::: code-group

<<< @/snippets/l10n/uz/headless-react.tsx [React]

<<< @/snippets/l10n/uz/HeadlessToolbar.vue [Vue]

:::

Prop getter natijasiga o'z props'laringizni qo'shish uchun `@writeon/react`'dagi `mergeProps()`'dan yoki Vue'ning o'zidagi `vue`'dan olinadigan `mergeProps()`'dan foydalaning: ikkalasi ham hodisa handler'larini almashtirmay, ketma-ket ulaydi.

## Joylashtirish

Controller'lar hech narsani joylashtirmaydi. Matnga ergashadigan popup'lar (bubble, taklif ro'yxatlari) [Floating UI](https://floating-ui.com)'ning virtual elementlariga mos `reference`'ni beradi:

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

To'liq misol uchun [O'z toolbar'ingiz](../recipes/custom-toolbar) sahifasiga qarang.
