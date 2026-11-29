---
source: 4c59ff53
---

# Paketlar

Har bir paket nomi uning [API ma'lumotnomasiga](/api/reference) olib boradi. Ma'lumotnoma muharriringiz kursor ustida ko'rsatadigan JSDoc'dan avtomatik yasaladi va faqat ingliz tilida. Har bir ochiq subpath'ning (masalan, `@writeon/core/commands`) alohida sahifasi bor.

| Paket                | Nima u                                                                                                                       |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| [`@writeon/core`](/api/core/reference) | `createEditor`, extension (kengaytma) tizimi, `basic()` preset'i (`/presets`), command'lar (`/commands`), `debounce`, `migrateDoc` |
| [`@writeon/react`](/api/react/reference) | `useEditor`, `useEditorState`, `<EditorContent>`, UI hook'lari                                                                |
| [`@writeon/vue`](/api/vue/reference) | `useEditor`, `useEditorState`, `<EditorContent>`, UI composable'lari                                                          |
| [`@writeon/ui`](/api/ui/reference) | Headless controller'lar: toolbar, menyu, havola, tooltip, rasm dialogi, bubble, takliflar; `uz`, `ru` lokallari                |
| [`@writeon/kit`](/api/kit/reference) | Standart kit: `style.css`, `mountToolbar`, `/advanced`, `/react`, `/vue`                                                      |
| [`@writeon/advanced`](/api/advanced/reference) | Vazifalar ro'yxati, kod bloklari, rasmlar va yuklash, jadvallar, mention'lar; `/schema`                                       |
| [`@writeon/html`](/api/html/reference) | `toHTML`, `fromHTML`, `officePaste`                                                                                           |
| [`@writeon/markdown`](/api/markdown/reference) | `toMarkdown`, `fromMarkdown`, `/paste`                                                                                        |
| [`@writeon/server`](/api/server/reference) | `validate`, `toSafeHTML`                                                                                                      |
