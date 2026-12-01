import { configure, fireEvent, screen } from '@testing-library/react-native'

import { resetMockDb } from '@/data/mock-db'
import { resetNativeMocks } from '@/test/native-mocks'
import { MANAGER_EMAIL, renderOfficeScreen } from '@/test/office-flow'
import { clearStored } from '@/test/render'

import { OverviewScreen } from './OverviewScreen'

/* Kỳ tuỳ chọn của tab Tổng quan, trên seed neo 14/09/2026. */

configure({ asyncUtilTimeout: 5000 })

beforeEach(() => {
  jest.useFakeTimers({
    now: new Date('2026-09-14T03:00:00Z'),
    doNotFake: ['nextTick', 'setImmediate', 'clearImmediate', 'setInterval', 'clearInterval', 'setTimeout', 'clearTimeout', 'queueMicrotask'],
  })
  resetMockDb()
  clearStored()
  resetNativeMocks()
})

afterEach(() => {
  jest.useRealTimers()
})

async function openCustomPeriod() {
  await renderOfficeScreen(<OverviewScreen />, { email: MANAGER_EMAIL })
  await screen.findByText('16/08/2026 – 14/09/2026')
  await fireEvent.press(screen.getByRole('tab', { name: 'Tuỳ chọn' }))
  await screen.findByRole('header', { name: 'Kỳ tuỳ chọn' })
}

async function type(from: string, to: string) {
  await fireEvent.changeText(screen.getByLabelText('Từ ngày'), from)
  await fireEvent.changeText(screen.getByLabelText('Đến ngày'), to)
  await fireEvent.press(screen.getByRole('button', { name: 'Xem kỳ này' }))
}

test('điền sẵn kỳ đang xem, nhập kỳ khác thì số tính lại theo kỳ đó', async () => {
  await openCustomPeriod()
  expect(screen.getByLabelText('Từ ngày').props.value).toBe('16/08/2026')
  expect(screen.getByLabelText('Đến ngày').props.value).toBe('14/09/2026')

  await type('08/09/2026', '14/09/2026')
  expect(await screen.findByText('08/09/2026 – 14/09/2026')).toBeOnTheScreen()
  expect(screen.getByRole('tab', { name: 'Tuỳ chọn', selected: true })).toBeOnTheScreen()
  expect(screen.getByLabelText(/^Chuyến hoàn thành: \d+ \/ 5 chuyến, /)).toBeOnTheScreen()
  expect(screen.queryByRole('header', { name: 'Kỳ tuỳ chọn' })).toBeNull()

  // Bấm lại ô đang chọn thì mở lại tờ với kỳ vừa nhập
  await fireEvent.press(screen.getByRole('tab', { name: 'Tuỳ chọn' }))
  expect((await screen.findByLabelText('Từ ngày')).props.value).toBe('08/09/2026')
})

test('ngày sai, kỳ ngược và kỳ quá dài: nói ở ô, không đổi kỳ', async () => {
  await openCustomPeriod()
  await type('31/02/2026', '14/09/2026')
  expect(await screen.findByText('Nhập ngày có thật, dạng dd/mm/yyyy.')).toBeOnTheScreen()
  await type('14/09/2026', '01/09/2026')
  expect(await screen.findByText('Ngày cuối phải từ ngày đầu trở đi.')).toBeOnTheScreen()
  await type('01/01/2025', '14/09/2026')
  expect(await screen.findByText('Kỳ dài tối đa 366 ngày.')).toBeOnTheScreen()

  await fireEvent.press(screen.getByRole('button', { name: 'Đóng' }))
  expect(screen.getByText('16/08/2026 – 14/09/2026')).toBeOnTheScreen()
  expect(screen.getByRole('tab', { name: '30 ngày', selected: true })).toBeOnTheScreen()
})
