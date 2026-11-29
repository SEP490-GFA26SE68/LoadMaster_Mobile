import type { ServerLoadingSession, ServerPlacement } from '../warehouse-server-model'
import { planIdentity } from './plan-identity'

const placement: ServerPlacement = {
  id: '901',
  packageId: '41',
  name: 'Tủ lạnh 180 lít',
  barcode: null,
  packageCode: 'DMX-01',
  qrToken: 'qr-901',
  x: 0,
  y: 0,
  z: 0,
  lengthCm: 60,
  widthCm: 60,
  heightCm: 150,
  weightKg: 42,
  sequence: 1,
  stopSequence: 1,
  stopName: 'Điện máy Xanh Biên Hoà',
}

const session: ServerLoadingSession = {
  tripId: '51',
  code: 'TRIP-51',
  vehicle: 'Xe tải 1,5 tấn',
  licensePlate: null,
  vehiclePresence: null,
  box: { innerLengthCm: 420, innerWidthCm: 180, innerHeightCm: 190 },
  placements: [placement],
  outcomes: {},
  staging: {},
  stagingRequired: false,
  stagingComplete: true,
  pendingManual: 0,
  completed: false,
  loadPlanId: '77',
  executionId: '5',
  source: { tripId: 51 },
}

test('a moved package or another loading session gives another key', () => {
  const key = planIdentity(session)
  expect(planIdentity({ ...session, placements: [{ ...placement, x: 10 }] })).not.toBe(key)
  expect(planIdentity({ ...session, placements: [{ ...placement, heightCm: 140 }] })).not.toBe(key)
  expect(planIdentity({ ...session, executionId: '6' })).not.toBe(key)
  expect(planIdentity({ ...session, loadPlanId: '78' })).not.toBe(key)
  expect(planIdentity({ ...session, box: { innerLengthCm: 420, innerWidthCm: 180, innerHeightCm: 200 } })).not.toBe(key)
})

test('progress of the loading session keeps the key', () => {
  const key = planIdentity(session)
  expect(planIdentity({ ...session, outcomes: { '901': 'confirmed' } })).toBe(key)
  expect(planIdentity({ ...session, pendingManual: 1, source: { tripId: 51, changed: true } })).toBe(key)
})
