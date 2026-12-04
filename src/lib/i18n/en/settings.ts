import type { Dictionary } from '../types'
import type { settings as source } from '../vi/settings'

export const settings = {
  title: 'Settings',
  theme: {
    title: 'Appearance',
    options: { light: 'Light', dark: 'Dark', system: 'System' },
  },
  permissions: {
    title: 'Device permissions',
    camera: 'Camera',
    cameraUse: 'Scan QR codes on package labels',
    location: 'Location',
    locationUse: 'Send the vehicle position while a trip is running, even with the screen locked',
    granted: 'Allowed',
    denied: 'Not allowed',
    openSettings: 'Open device settings',
  },
  scan: {
    title: 'Scanning',
    vibrate: 'Vibrate when scanning',
    note: 'One buzz for the right package, two when it is not recorded.',
  },
  push: {
    title: 'Push notifications',
    toggle: 'Notify me when the app is closed',
    note: 'This phone gets the same items as the bell. Signing out stops them.',
    denied: 'This phone does not let the app send notifications. Turn them on in the phone settings.',
    unavailable: 'This phone cannot receive push notifications right now. Check the connection and try again.',
    failed: 'The server could not save this phone. Try again later.',
  },
  help: {
    title: 'Legal and help',
    privacy: 'Privacy policy',
    terms: 'Terms of use',
    faq: 'FAQ',
    opensBrowser: 'Opens in the browser',
    openFailed: 'This page could not be opened on this device.',
  },
  version: 'Version',
  dataSource: {
    title: 'Data source',
    mock: 'Sample data on this device. The app is not connected to a server: nothing you do here shows on the web app or other devices.',
    http: 'Server {url}',
    mixed: 'Server {url} for: {features}. Everything else uses sample data on this device.',
  },
} satisfies Dictionary<typeof source>
