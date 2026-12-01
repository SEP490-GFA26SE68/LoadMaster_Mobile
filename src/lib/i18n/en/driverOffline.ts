import type { Dictionary } from '../types'
import type { driverOffline as source } from '../vi/driverOffline'

export const driverOffline = {
  savedAt: 'Data read at {time}. This screen updates by itself once you are back online.',
  notice: {
    waiting: { one: '{count} action waiting to be sent', other: '{count} actions waiting to be sent' },
    failed: { one: 'The server refused {count} action recorded offline', other: 'The server refused {count} actions recorded offline' },
    open: 'View waiting actions',
  },
  sheet: {
    title: 'Waiting actions',
    description: 'Actions recorded at a stop while offline stay on this phone and are sent in order once you are back online.',
    held: 'A refused action holds back every later action of the same trip. Send it again, or discard it to continue.',
    close: 'Close',
    empty: 'Everything has been sent.',
  },
  item: {
    where: 'Stop {number} · {name} · {time}',
    waiting: 'Waiting to be sent',
    failed: 'Refused: {reason}',
    retry: 'Send again',
    drop: 'Discard',
    dropAsk: 'If you discard it, this action will not be recorded on the server.',
    dropCancel: 'Keep',
    dropConfirm: 'Discard for good',
  },
  commands: {
    arrive: 'Arrived at stop {number}',
    unload: 'Unload package {label}',
    manual: 'Manual confirmation of package {label}',
    issue: 'Issue on package {label}: {kind}',
    proof: 'Recipient photos and signature',
    complete: 'Complete stop {number}',
  },
  itemQueued: 'Waiting to be sent',
  proofQueued: 'Saved on this phone, waiting to be sent.',
  queuedStop: {
    title: 'Stop completion recorded',
    description: 'Completing stop {name} is recorded on this phone. Once you are back online the app sends it and opens the next stop.',
  },
} satisfies Dictionary<typeof source>
