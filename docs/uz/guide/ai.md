---
source: cc29e183
---

# AI yordamchilari bilan ishlash

Editor ichida AI yo'q. Bu hujjatlar kod yozadigan AI yordamchilari (Claude Code, Cursor, Copilot va boshqalar) o'qishi uchun ham tayyorlangan, shunda ular siz uchun yozadigan kod haqiqiy API'dan foydalanadi.

## Oddiy matn ko'rinishidagi hujjatlar

| Fayl | Nima u |
| --- | --- |
| <a href="/llms.txt" target="_self"><code>/llms.txt</code></a> | Har bir sahifa ro'yxati, har biriga bir qatorlik izoh bilan ([llmstxt.org](https://llmstxt.org) formati) |
| <a href="/llms-full.txt" target="_self"><code>/llms-full.txt</code></a> | Butun qo'llanma, retseptlar va to'liq API ma'lumotnomasi bitta faylda, barcha kod misollari ichida |
| `/<sahifa>.md` | Istalgan sahifaning toza Markdown nusxasi: manziliga `.md` qo'shing, masalan <a href="/guide/kit.md" target="_self"><code>/guide/kit.md</code></a> |

Ular har build'da (`pnpm docs:build`; `docs:dev`'da emas) shu sayt bilan bir xil manbadan yasaladi, shuning uchun hech qachon eskirmaydi. Faqat ingliz tilida.

Yordamchingiz editor kodini yozayotganda unga `llms-full.txt` bering. Sahifalarni o'zi ocha oladigan bo'lsa, `llms.txt` yetarli.

## AGENTS.md

Yordamchilar loyihadagi doimiy ko'rsatmalar faylini o'qiydi: `AGENTS.md`, `CLAUDE.md` yoki vositangizdagi shunga o'xshash fayl. Quyidagi blokni o'sha faylga nusxalang, shunda har bir sessiya eng muhim qoidalar bilan boshlanadi. Blok ingliz tilida: AI yordamchilari uchun shunisi aniqroq.

<<< @/snippets/agents.md

Undagi har bir qoida shu qo'llanmada tushuntirilgan: [saqlash](./saving), [xavfsizlik](./security), [asosiy tushunchalar](./concepts), [oddiy va kengaytirilgan](./basic-and-advanced).

## Tiplar va JSDoc

Har bir ochiq funksiya, tip va parametrda JSDoc bor, ko'pincha misol bilan. `node_modules`'ni o'qiydigan yoki muharriringizning language server'idan foydalanadigan yordamchilar ham uni ko'radi, aynan siz o'rnatgan versiya uchun.
