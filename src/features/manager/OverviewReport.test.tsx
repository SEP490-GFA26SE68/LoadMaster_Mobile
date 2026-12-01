import { configure, fireEvent, screen } from '@testing-library/react-native'
import { Text } from 'react-native'

import { resetMockDb } from '@/data/mock-db'
import { useAuth } from '@/features/auth/AuthProvider'
import { hasNativeModule } from '@/lib/native-module'
import { expoPrint, expoSharing, resetNativeMocks, savedFiles, setSharing } from '@/test/native-mocks'
import { MANAGER_EMAIL, renderOfficeScreen } from '@/test/office-flow'
import { clearStored } from '@/test/render'
import { WAREHOUSE_EMAIL } from '@/test/warehouse-flow'

import { ExportReport } from './overview/ExportReport'
import type { DashboardSummary } from './dashboard-summary'
import { OverviewScreen } from './OverviewScreen'

/* Xuất báo cáo của tab Tổng quan: máy dựng PDF từ số đang xem, rồi đưa cho hộp chia sẻ hoặc hộp in. Seed neo 14/09/2026. */

jest.mock('@/lib/native-module', () => ({ hasNativeModule: jest.fn(() => true) }))

configure({ asyncUtilTimeout: 5000 })

beforeEach(() => {
  jest.useFakeTimers({
    now: new Date('2026-09-14T03:00:00Z'),
    doNotFake: ['nextTick', 'setImmediate', 'clearImmediate', 'setInterval', 'clearInterval', 'setTimeout', 'clearTimeout', 'queueMicrotask'],
  })
  jest.mocked(hasNativeModule).mockReturnValue(true)
  resetMockDb()
  clearStored()
  resetNativeMocks()
})

afterEach(() => {
  jest.useRealTimers()
})

const FILE = 'bao-cao-van-hanh_2026-08-16_2026-09-14.pdf'

async function exportReport() {
  await renderOfficeScreen(<OverviewScreen />, { email: MANAGER_EMAIL })
  await fireEvent.press(await screen.findByRole('button', { name: 'Xuất báo cáo' }))
}

test('dựng PDF từ số của kỳ đang xem rồi mở hộp chia sẻ của máy', async () => {
  await exportReport()
  expect(await screen.findByRole('header', { name: 'Báo cáo đã sẵn sàng' })).toBeOnTheScreen()
  expect(screen.getByText(`Tệp ${FILE}.`)).toBeOnTheScreen()
  expect(savedFiles()).toEqual({ [`file:///cache/${FILE}`]: [0x25, 0x50, 0x44, 0x46] })

  const { html } = expoPrint.printToFileAsync.mock.calls[0]?.[0] as { html: string }
  expect(html).toContain('<h1>Báo cáo vận hành</h1>')
  expect(html).toContain('Kỳ: 16/08/2026 – 14/09/2026')
  expect(html).toContain('TRIP-2026-0914')

  await fireEvent.press(screen.getByRole('button', { name: 'Chia sẻ PDF' }))
  expect(expoSharing.shareAsync).toHaveBeenCalledWith(`file:///cache/${FILE}`, expect.objectContaining({ mimeType: 'application/pdf' }))

  await fireEvent.press(screen.getByRole('button', { name: 'In' }))
  expect(expoPrint.printAsync).toHaveBeenCalledWith({ uri: `file:///cache/${FILE}` })
})

test('máy không có hộp chia sẻ thì chỉ còn nút In', async () => {
  setSharing(false)
  await exportReport()
  expect(await screen.findByRole('button', { name: 'In' })).toBeOnTheScreen()
  expect(screen.queryByRole('button', { name: 'Chia sẻ PDF' })).toBeNull()
})

test('máy không dựng được PDF: lỗi nằm ngay trên nút, không mở tờ', async () => {
  expoPrint.printToFileAsync.mockRejectedValueOnce(new Error('webview'))
  await exportReport()
  expect(await screen.findByText('Không dựng được tệp PDF. Thử lại.')).toBeOnTheScreen()
  expect(screen.queryByRole('header', { name: 'Báo cáo đã sẵn sàng' })).toBeNull()
  expect(savedFiles()).toEqual({})
})

test('bản cài cũ thiếu phần in thì không có nút', async () => {
  jest.mocked(hasNativeModule).mockImplementation((name) => name !== 'ExpoPrint')
  await renderOfficeScreen(<OverviewScreen />, { email: MANAGER_EMAIL })
  expect(await screen.findByText('Chuyến trong kỳ')).toBeOnTheScreen()
  expect(screen.queryByRole('button', { name: 'Xuất báo cáo' })).toBeNull()
})

test('kỳ không có chuyến thì không có gì để xuất', async () => {
  await renderOfficeScreen(<OverviewScreen />, { email: MANAGER_EMAIL })
  await screen.findByRole('button', { name: 'Xuất báo cáo' })
  await fireEvent.press(screen.getByRole('tab', { name: 'Tuỳ chọn' }))
  await fireEvent.changeText(await screen.findByLabelText('Từ ngày'), '01/01/2025')
  await fireEvent.changeText(screen.getByLabelText('Đến ngày'), '02/01/2025')
  await fireEvent.press(screen.getByRole('button', { name: 'Xem kỳ này' }))
  expect(await screen.findByText('Không có chuyến nào trong kỳ')).toBeOnTheScreen()
  expect(screen.queryByRole('button', { name: 'Xuất báo cáo' })).toBeNull()
})

/** Vai trò của phiên: có chữ này là phiên đã mở xong. */
function SignedInRole() {
  return <Text>{useAuth().user?.role}</Text>
}

test('người không có quyền xuất báo cáo thì không có nút', async () => {
  const summary = { period: { from: '2026-09-01', to: '2026-09-14' }, tripCount: 1 } as DashboardSummary
  await renderOfficeScreen(
    <>
      <SignedInRole />
      <ExportReport summary={summary} />
    </>,
    { email: WAREHOUSE_EMAIL },
  )
  expect(await screen.findByText('warehouse')).toBeOnTheScreen()
  expect(screen.queryByRole('button', { name: 'Xuất báo cáo' })).toBeNull()
})
