import { configure, fireEvent, screen, waitFor } from '@testing-library/react-native'
import { Text } from 'react-native'

import { ApiError } from '@/data/http'
import { resetMockDb } from '@/data/mock-db'
import { useAuth } from '@/features/auth/AuthProvider'
import { expoPrint, expoSharing, failNextSave, resetNativeMocks, savedFiles, setSharing } from '@/test/native-mocks'
import { MANAGER_EMAIL, renderOfficeScreen } from '@/test/office-flow'
import { clearStored } from '@/test/render'
import { WAREHOUSE_EMAIL } from '@/test/warehouse-flow'

import { fetchLabels, fetchTripLabels, packagesCapabilities } from '../packages-api'

import { LabelButton } from './LabelButton'

/* Nút In nhãn: tải tệp PDF của máy chủ, rồi đưa cho hộp in hoặc hộp chia sẻ của máy. */

jest.mock('../packages-api', () => {
  const actual = jest.requireActual<typeof import('../packages-api')>('../packages-api')
  return { ...actual, packagesCapabilities: jest.fn(actual.packagesCapabilities), fetchLabels: jest.fn(), fetchTripLabels: jest.fn() }
})

configure({ asyncUtilTimeout: 5000 })

beforeEach(() => {
  resetMockDb()
  clearStored()
  resetNativeMocks()
  jest.mocked(packagesCapabilities).mockReturnValue({
    statuses: ['IMPORTED'],
    flags: [],
    tripLinks: false,
    requirementLinks: true,
    requiresRequirement: true,
    cargoNotes: true,
    labels: true,
    editableStatuses: ['IMPORTED'],
  })
})

const PDF = new Uint8Array([37, 80, 68, 70])

/** Vai trò của phiên: có chữ này là phiên đã mở xong. */
function SignedInRole() {
  return <Text>{useAuth().user?.role}</Text>
}

const open = (email = WAREHOUSE_EMAIL) =>
  renderOfficeScreen(
    <>
      <SignedInRole />
      <LabelButton source={{ packageIds: ['7001', '7002'] }} fileStem="PKG-7">
        In nhãn
      </LabelButton>
    </>,
    { email },
  )

const ready = async () => {
  jest.mocked(fetchLabels).mockResolvedValueOnce(PDF)
  await open()
  await fireEvent.press(await screen.findByRole('button', { name: 'In nhãn' }))
  await screen.findByRole('header', { name: 'Nhãn đã sẵn sàng' })
}

test('tải nhãn của đúng các kiện, ghi tệp rồi mở hộp in của máy', async () => {
  await ready()
  expect(fetchLabels).toHaveBeenCalledWith(['7001', '7002'])
  expect(savedFiles()).toEqual({ 'file:///cache/nhan-PKG-7.pdf': [37, 80, 68, 70] })
  expect(screen.getByText('Tệp nhan-PKG-7.pdf, mỗi kiện một nhãn kèm mã QR.')).toBeOnTheScreen()
  await fireEvent.press(screen.getByRole('button', { name: 'In' }))
  await waitFor(() => expect(expoPrint.printAsync).toHaveBeenCalledWith({ uri: 'file:///cache/nhan-PKG-7.pdf' }))
})

test('chia sẻ đúng tệp đó', async () => {
  await ready()
  await fireEvent.press(screen.getByRole('button', { name: 'Chia sẻ PDF' }))
  await waitFor(() => expect(expoSharing.shareAsync.mock.calls[0]?.[0]).toBe('file:///cache/nhan-PKG-7.pdf'))
})

test('Đóng tờ; in lại thì tải tệp mới', async () => {
  await ready()
  await fireEvent.press(screen.getByRole('button', { name: 'Đóng' }))
  await waitFor(() => expect(screen.queryByRole('header', { name: 'Nhãn đã sẵn sàng' })).toBeNull())
  jest.mocked(fetchLabels).mockResolvedValueOnce(PDF)
  await fireEvent.press(screen.getByRole('button', { name: 'In nhãn' }))
  expect(await screen.findByRole('header', { name: 'Nhãn đã sẵn sàng' })).toBeOnTheScreen()
  expect(fetchLabels).toHaveBeenCalledTimes(2)
})

test('máy không có hộp chia sẻ thì không có nút chia sẻ', async () => {
  setSharing(false)
  await ready()
  expect(screen.getByRole('button', { name: 'In' })).toBeOnTheScreen()
  expect(screen.queryByRole('button', { name: 'Chia sẻ PDF' })).toBeNull()
})

test('in lỗi thì nói trong tờ, tờ vẫn mở để thử lại', async () => {
  await ready()
  expoPrint.printAsync.mockRejectedValueOnce(new Error('không có máy in'))
  await fireEvent.press(screen.getByRole('button', { name: 'In' }))
  expect(await screen.findByText('Không in được. Kiểm tra máy in rồi thử lại, hoặc chia sẻ tệp PDF.')).toBeOnTheScreen()
  expect(screen.getByRole('button', { name: 'In' })).toBeOnTheScreen()
})

test('máy chủ từ chối hay máy không ghi được tệp thì nói rõ, không mở tờ', async () => {
  jest.mocked(fetchLabels).mockRejectedValueOnce(new ApiError('UNAUTHORIZED', { status: 403 }))
  await open()
  const button = await screen.findByRole('button', { name: 'In nhãn' })
  await fireEvent.press(button)
  expect(await screen.findByText('Bạn không có quyền làm việc này.')).toBeOnTheScreen()

  jest.mocked(fetchLabels).mockResolvedValueOnce(PDF)
  failNextSave()
  await fireEvent.press(button)
  expect(await screen.findByText(/^Không lưu được tệp nhãn vào máy/)).toBeOnTheScreen()
  expect(screen.queryByRole('header', { name: 'Nhãn đã sẵn sàng' })).toBeNull()
})

test('nhãn của cả chuyến', async () => {
  jest.mocked(fetchTripLabels).mockResolvedValueOnce(PDF)
  await renderOfficeScreen(
    <LabelButton source={{ tripId: '41' }} fileStem="TRIP-41" accessibilityLabel="In nhãn các kiện của chuyến TRIP-41">
      In nhãn của chuyến
    </LabelButton>,
    { email: WAREHOUSE_EMAIL },
  )
  await fireEvent.press(await screen.findByRole('button', { name: 'In nhãn các kiện của chuyến TRIP-41' }))
  expect(await screen.findByText('Tệp nhan-TRIP-41.pdf, mỗi kiện một nhãn kèm mã QR.')).toBeOnTheScreen()
  expect(fetchTripLabels).toHaveBeenCalledWith('41')
})

test('không có quyền in nhãn, hay nguồn không dựng nhãn, thì không có nút', async () => {
  const first = await open(MANAGER_EMAIL)
  await screen.findByText('companyManager')
  expect(screen.queryByRole('button', { name: 'In nhãn' })).toBeNull()
  await first.unmount()

  jest.mocked(packagesCapabilities).mockReturnValue({ ...packagesCapabilities(), labels: false })
  await open()
  await screen.findByText('warehouse')
  expect(screen.queryByRole('button', { name: 'In nhãn' })).toBeNull()
})
