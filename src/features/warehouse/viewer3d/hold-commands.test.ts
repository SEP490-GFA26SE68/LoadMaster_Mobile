import type { Revision, Trip } from '@/lib/mock-db'

import type { ServerLoadingSession, ServerPlacement } from '../warehouse-server-model'
import { mockLoadingCommand, serverLoadingCommand } from './hold-commands'

const raw = { tripId: 51, placements: [{ placementId: 901 }] }

test('serverLoadingCommand sends the raw session and the placement id of the current step', () => {
  const session = { source: raw } as unknown as ServerLoadingSession
  const current = { id: '901' } as ServerPlacement

  expect(serverLoadingCommand(session, current, 'en')).toEqual({
    kind: 'render',
    locale: 'en',
    mode: 'loading',
    source: { kind: 'server', session: raw },
    currentId: '901',
    leftOutIds: [],
    selectedId: null,
  })
  expect(serverLoadingCommand(session, undefined, 'vi')).toMatchObject({ locale: 'vi', currentId: null })
})

test('mockLoadingCommand sends only what the embed rebuilds the scene from, with the packages left at the warehouse', () => {
  const trip = { id: 'TRIP-1', stops: [{ id: 'STOP-01' }], inputVersion: 3, phase: 'loading', loading: { steps: [] } } as unknown as Trip
  const plan = { id: 'REV-1', request: { r: 1 }, result: { s: 2 }, ordersRecomputed: true, createdAt: 'x' } as unknown as Revision

  expect(mockLoadingCommand(trip, plan, 'PKG-001-02', ['PKG-001-01'], 'vi')).toEqual({
    kind: 'render',
    locale: 'vi',
    mode: 'loading',
    source: {
      kind: 'mock',
      trip: { id: 'TRIP-1', stops: [{ id: 'STOP-01' }], inputVersion: 3 },
      revision: { request: { r: 1 }, result: { s: 2 }, ordersRecomputed: true },
    },
    currentId: 'PKG-001-02',
    leftOutIds: ['PKG-001-01'],
    selectedId: null,
  })
})
