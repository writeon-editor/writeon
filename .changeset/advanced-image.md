---
"@mfsv-rte/advanced": minor
"@mfsv-rte/markdown": minor
---

Add images. `advancedSchema()` gains a block `image` node whose `src` must be http(s) or relative (raster `data:` URLs only with `image: { dataUrls: true }`, never SVG), enforced everywhere including the server. New `insertImage`, `updateImage`, `imageUpload({ upload })` for pasted, dropped and picked files with an accessible progress placeholder, `uploadImages()`, and `fetchUploader` / `presignedUploader`. Markdown reads and writes images; an empty alt reads as "not described yet".
