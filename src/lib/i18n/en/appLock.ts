import type { Dictionary } from '../types'
import type { appLock as source } from '../vi/appLock'

export const appLock = {
  title: 'App lock',
  toggle: 'Unlock with fingerprint, face or the phone passcode',
  hint: 'Asks again when you open the app, or when you come back after {minutes} minutes.',
  noDeviceLock: 'This phone has no screen lock. Set a fingerprint, face or PIN in the phone settings, then turn this on.',
  failed: 'The phone could not confirm it is you. Try again.',
  notSaved: 'The phone could not save this choice. Try again.',
  prompt: { unlock: 'Unlock LoadMaster', confirm: 'Confirm it is you', cancel: 'Cancel' },
  lock: {
    title: 'The app is locked',
    signedInAs: 'Signed in as',
    unlock: 'Unlock',
    failed: 'The phone could not confirm it is you. Try again, or sign out and sign in with your password.',
    unavailable: 'The phone no longer has a screen lock to confirm with. Sign out and sign in with your password.',
  },
} satisfies Dictionary<typeof source>
