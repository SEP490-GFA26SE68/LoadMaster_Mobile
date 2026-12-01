import type { Dictionary } from '../types'
import type { proof as source } from '../vi/proof'

export const proof = {
  open: 'Photos and signature',
  sheet: {
    title: 'Proof of delivery at stop {number}',
    description: 'Photograph the delivered goods and have the recipient sign. Optional.',
    replaces: 'Saving again replaces every photo and signature saved for this stop.',
    cancel: 'Cancel',
    save: 'Save',
  },
  photos: {
    title: 'Delivery photos',
    count: '{count}/{max} photos',
    take: 'Take photo',
    choose: 'Choose from library',
    remove: 'Remove photo {index}',
    denied: 'LoadMaster is not allowed to use the camera. Allow it in your phone settings, or choose photos from the library.',
    failed: 'The photo could not be read. Please try again.',
  },
  signature: {
    title: 'Recipient signature',
    pad: 'Recipient signature box',
    hint: 'Sign here with a finger',
    signed: 'Signed',
    unsigned: 'Not signed',
    again: 'Sign again',
  },
  recipient: 'Recipient name',
  saved: 'Saved: {summary}',
  summary: {
    photos: { one: '{count} photo', other: '{count} photos' },
    signature: 'signature',
    recipient: 'recipient {name}',
  },
  missing: 'No photo or recipient signature yet — you can still complete the stop.',
  card: {
    title: 'Proof of delivery',
    recipient: 'Recipient: {name}',
    capturedBy: 'Saved by {name} at {time}',
    capturedAt: 'Saved at {time}',
    photo: 'Photo {index} at stop {number}',
    signature: 'Signature at stop {number}',
    open: 'View full size: {name}',
    loading: 'Loading {name}',
    retry: 'Reload {name}',
    failed: 'Proof of delivery could not be loaded.',
  },
} satisfies Dictionary<typeof source>
