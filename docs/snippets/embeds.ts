import {
  embed,
  insertEmbed,
  updateEmbed,
} from '@mfsv-rte/advanced/embed'
import { createEditor } from '@mfsv-rte/core'
import { basic } from '@mfsv-rte/core/presets'

// The blocks your front end knows how to render.
export const extensions = [
  ...basic(),
  embed({
    kinds: [
      { id: 'pickup-branches', label: 'Pickup branches' },
      {
        id: 'product-list',
        label: 'Products',
        props: {
          category: {
            type: 'string',
            label: 'Category',
            required: true,
          },
          limit: {
            type: 'number',
            label: 'How many',
            integer: true,
            min: 1,
            max: 24,
            default: 8,
          },
        },
      },
    ],
  }),
]

const editor = createEditor({ extensions, label: 'Page' })

// Fails (returns false) while a required field is missing.
editor.run(insertEmbed('product-list', { category: 'drills' }))

// With the block selected: change its settings.
editor.run(updateEmbed({ category: 'saws', limit: 12 }))
