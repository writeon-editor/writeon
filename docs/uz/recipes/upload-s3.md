---
source: 01c68c4d
---

# Rasmlarni S3'ga yuklash

Brauzerdan to'g'ridan-to'g'ri obyekt omboriga (S3, R2, GCS) yuklash katta fayllarni ilova serveringizdan uzoqda saqlaydi. Backend'ingiz faqat yuklashni imzolaydi.

<<< @/snippets/upload-s3.ts

Nima sodir bo'ladi:

1. Foydalanuvchi rasmni sudrab tashlaydi, joylashtiradi yoki tanlaydi. `imageUpload()` turini (sukut bo'yicha PNG, JPEG, GIF va WebP, SVG hech qachon) va hajmini tekshiradi hamda rasm tushadigan joyda jarayonni ko'rsatuvchi o'rinbosar (placeholder) chiqaradi.
2. `presignedUploader` backend'ingizdan manzil so'raydi, keyin faylni o'sha yerga `PUT` qiladi va jarayon haqida xabar berib turadi.
3. O'rinbosar `publicUrl`'li rasm bilan almashtiriladi. Uning alt matni `null`, shuning uchun u tavsif kerak deb belgilanadi.

Xato bo'lganda o'rinbosar yo'qoladi va `onError` `code` (`type`, `size`, `upload`, `src`) hamda `file`'li `ImageUploadError` oladi. Standart kit bu xatolarni siz uchun ko'rsatadi va e'lon qiladi.

## Backend

Har bir so'rov uchun bitta obyekt kalitini imzolang, hech qachon prefiksni emas. Sizga aytilgan tur va hajmni o'zingiz ruxsat berganlari bilan solishtiring. Imzo `Content-Type` sarlavhasini talab qiladigan qilib yarating, shunda saqlangan obyekt HTML sifatida berilmaydi.

Oddiy multipart endpoint ham ishlaydi: `fetchUploader({ url: '/api/images' })` `url`'li JSON javob kutadi.
