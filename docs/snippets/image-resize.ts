import {
  advancedSchema,
  imageResize,
  resizeImage,
} from '@writeon/advanced'
import { createEditor } from '@writeon/core'
import { basic } from '@writeon/core/presets'

const editor = createEditor({
  extensions: [
    ...basic(),
    advancedSchema(),
    // Handles at the corners and sides of the selected image. Drag
    // one to resize; the proportions are kept.
    imageResize({ minWidth: 48 }),
  ],
  label: 'Article',
  element: document.querySelector<HTMLElement>('#editor')!,
})

// Sizes for keyboard users: a part of the image's natural size.
// false while no image is selected or the image is still loading.
editor.run(resizeImage(0.5))
editor.run(resizeImage(1))
