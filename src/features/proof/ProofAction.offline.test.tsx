import { screen } from '@testing-library/react-native'

import { resetMockDb } from '@/data/mock-db'
import { renderApp } from '@/test/render'

import { ProofAction } from './ProofAction'

beforeEach(() => resetMockDb())

const STOP = { number: 2, ref: '902' }
const SAVED = { stopRef: '902', stopNumber: 2, stopName: 'Biên Hoà', capturedAt: '2026-10-16T02:20:00.000Z', photoIds: ['31'], signatureId: null }

test('bộ vừa lưu lúc mất mạng: nói đang chờ gửi thay cho bộ cũ của máy chủ', async () => {
  const view = await renderApp(<ProofAction tripId="41" stop={STOP} saved={SAVED} queued />)
  expect(await screen.findByText('Đã lưu trên máy, chờ gửi lên máy chủ.')).toBeOnTheScreen()
  expect(screen.queryByText(/1 ảnh/)).toBeNull()

  await view.unmount()
  await renderApp(<ProofAction tripId="41" stop={STOP} saved={SAVED} queued={false} />)
  expect(await screen.findByText(/1 ảnh/)).toBeOnTheScreen()
})
