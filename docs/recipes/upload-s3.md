---
description: "Upload images from the browser straight to S3, R2 or GCS with presigned URLs signed by your backend."
---

# Image uploads to S3

Uploading straight from the browser to object storage (S3, R2, GCS) keeps large files off your app server. Your backend only signs the upload.

<<< @/snippets/upload-s3.ts

What happens:

1. The user drops, pastes or picks an image. `imageUpload()` checks the type (PNG, JPEG, GIF and WebP by default, never SVG) and size, and shows a placeholder with progress where the image will go.
2. `presignedUploader` asks your backend for a target, then `PUT`s the file there, reporting progress.
3. The placeholder is replaced by the image with `publicUrl`. Its alt text is `null`, so it is marked as needing a description.

On failure the placeholder disappears and `onError` gets an `ImageUploadError` with a `code` (`type`, `size`, `upload`, `src`) and the `file`. The default kit shows and announces these errors for you.

## The backend

Sign one object key per request, never a prefix, and check the type and size you are told against what you allow. Make the signature require the `Content-Type` header, so the stored object cannot be served as HTML.

A plain multipart endpoint works too: `fetchUploader({ url: '/api/images' })` expects a JSON response with `url`.
