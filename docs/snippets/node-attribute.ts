import { defineExtension } from '@writeon/core/extension'

// Keeps data-attachment-id on images, which an older editor wrote and
// the backend links uploaded files by.
export const attachmentId = defineExtension(() => ({
  name: 'attachmentId',
  attributes: [
    {
      types: ['image'],
      name: 'attachmentId',
      default: null,
      // validate() resets any other value to the default.
      validate: (value) =>
        typeof value === 'string' && /^\d{1,20}$/.test(value),
      // undefined: the default.
      parse: (element) =>
        element.getAttribute('data-attachment-id') ?? undefined,
      render: (value) =>
        value ? { 'data-attachment-id': String(value) } : null,
    },
  ],
}))
