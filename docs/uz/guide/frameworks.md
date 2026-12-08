---
source: 82f1ce9c
---

# Boshqa framework'lar

React va Vue uchun adapterlar bor (`@writeon/react`, `@writeon/vue`). Qolgan framework'larda ham adaptersiz ishlaydi: yadro hech qanday framework'siz, oddiy TypeScript, [standart kit](./kit) toolbar'i esa oddiy DOM. Muharrirni framework'ga ulash to'rt qadam:

| Qadam | Nimani chaqirish | Qachon |
| --- | --- | --- |
| Yaratish | `createEditor({ extensions, label })` | Har bir komponentga bir marta. DOM hali kerak emas. |
| Mount | `editor.mount(element)` | Element paydo bo'lganda, birinchi render'dan keyin. |
| Holatni o'qish | `editor.subscribe(listener)` va `editor.getSnapshot()` | UI muharrir holatini ko'rsatganda (faol mark'lar, undo). |
| Yo'q qilish | `editor.destroy()` | Komponent yo'qolganda. |

`subscribe()` listener'ni **qiymatsiz** chaqiradi, nechta o'zgarish bo'lmasin, bir microtask'da ko'pi bilan bir marta. Yangi holatni `getSnapshot()` bilan o'qing: holat o'zgarmaguncha u o'sha obyektning o'zini qaytaradi, shuning uchun framework'lar havola (reference) bo'yicha solishtira oladi.

Har qanday framework'da har bir komponent shu qadamlardan o'tadi (uning *hayot sikli*, lifecycle): yaratiladi, sahifada paydo bo'ladi, yangilanadi va yo'qoladi. Pastdagi misol ularni oddiy JavaScript'da qo'lda, log bilan bajaradi:

- **Mount** muharrirni ko'rsatadi. Hujjat oldindan bor edi; mount uni faqat elementga ulaydi.
- **Unmount**, keyin yana **Mount**: matn va `Ctrl+Z` (`⌘Z`) tarixi saqlanadi.
- **Bold + italic** ikkita command'ni ketma-ket bajaradi, listener esa bir marta chaqiriladi.
- **Destroy** listener'ni to'xtatadi va muharrirni bo'shatadi; undan qayta foydalanib bo'lmaydi.

<Demo name="lifecycle">

<<< @/snippets/l10n/uz/demo-lifecycle.ts

</Demo>

Quyidagi misollar CI'da build qilinadi va sinovdan o'tadi ([examples/svelte](https://github.com/writeon-editor/writeon/tree/main/examples/svelte), [examples/angular](https://github.com/writeon-editor/writeon/tree/main/examples/angular)).

## Svelte

Svelte 5. `createSubscriber` `subscribe()`'ni reaktiv qiymatga aylantiradi; ikkita action muharrirni va kit toolbar'ini mount qiladi.

::: code-group

<<< @/snippets/l10n/uz/svelte-writeon.svelte.ts [writeon.svelte.ts]

<<< @/snippets/l10n/uz/svelte-App.svelte [App.svelte]

:::

Rune'lar o'rniga Svelte store'lari bilan: `readable(editor.getSnapshot(), (set) => editor.subscribe(() => set(editor.getSnapshot())))`. Store o'z qiymatini subscriber'larga berishi kerak, shuning uchun `editor`'ning o'zi store emas.

## Angular

Angular 22, standalone va zone.js'siz (zoneless). Snapshot signal'da saqlanadi; shablon DOM'ga tushgach, `afterNextRender` muharrirni mount qiladi.

::: code-group

<<< @/snippets/l10n/uz/angular-writeon.ts [writeon.ts]

<<< @/snippets/l10n/uz/angular-app.component.ts [app.component.ts]

:::

`@writeon/kit/style.css`'ni `angular.json` ichidagi `styles`'ga qo'shing. Hali zone.js ishlatadigan ilovada `mount()`'ni `NgZone.runOutsideAngular()` ichida chaqiring: shunda muharrirning o'z DOM hodisalari har bir tugma bosilishida change detection'ni ishga tushirmaydi, signal esa ko'rinishni baribir yangilaydi.

## Solid, Lit va boshqalar

O'sha to'rt qadam, faqat shu framework'ning lifecycle'ida:

| Framework | Mount | Holat | Yo'q qilish |
| --- | --- | --- | --- |
| Solid | `onMount` | `createSignal`, `subscribe()`'dan yangilanadi | `onCleanup` |
| Lit | `firstUpdated` | reaktiv xususiyat, `subscribe()`'dan yangilanadi | `disconnectedCallback` |
| Oddiy JavaScript | element paydo bo'lganda | `subscribe()` | uni olib tashlaganingizda |

Oddiy JavaScript varianti [Boshlash](./getting-started) sahifasida.

## O'z UI'ingiz

Kit toolbar'i hamma joyda ishlaydi. O'zingiznikini qurish uchun [headless UI](./headless-ui) controller'lari ham shunday: `applyProps(element, props)` ularning atribut va hodisa handler'larini sizning elementlaringizga qo'yadi, uning [oddiy JavaScript](./headless-ui#plain-javascript) misolidagidek. Uni controller'ning `subscribe()`'idan chaqiring.

## Testlash

Paketlar faqat ES modul. Vitest ularni boricha ishga tushiradi. Jest'ga uning ESM rejimi kerak: `node --experimental-vm-modules node_modules/jest/bin/jest.js`, muharrirni mount qiladigan testlar uchun esa `testEnvironment: 'jsdom'`.
