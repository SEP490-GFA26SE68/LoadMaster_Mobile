import { configure, fireEvent, screen, waitFor } from '@testing-library/react-native'

import { ApiError } from '@/data/http'
import { getMockDb, resetMockDb } from '@/data/mock-db'
import * as driverApi from '@/features/driver/driver-api'
import { pickImages, takePhoto } from '@/lib/pick-images'
import { departLoadedTrip, DRIVER_EMAIL, labelsAt, LOADED_TRIP, renderTrip } from '@/test/driver-flow'
import { resetNativeMocks } from '@/test/native-mocks'
import { clearStored, signInAs } from '@/test/render'

import * as proofApi from './proof-api'

jest.mock('@/lib/pick-images', () => ({ pickImages: jest.fn(), takePhoto: jest.fn() }))

configure({ asyncUtilTimeout: 5000 })

const pick = jest.mocked(pickImages)
const take = jest.mocked(takePhoto)
const photo = (index: number) => `data:image/jpeg;base64,/9j${index}`
const OPEN = 'Ảnh và chữ ký'
const TITLE = 'Bằng chứng giao hàng tại điểm 1'

beforeEach(async () => {
  resetMockDb()
  clearStored()
  resetNativeMocks()
  pick.mockReset()
  take.mockReset()
  await signInAs(DRIVER_EMAIL)
})

afterEach(() => jest.restoreAllMocks())

const press = async (name: string) => fireEvent.press(await screen.findByRole('button', { name }))

async function openSheet() {
  await departLoadedTrip({ arrive: true })
  await renderTrip()
  await press(OPEN)
  expect(await screen.findByRole('header', { name: TITLE })).toBeOnTheScreen()
}

/** Ký một nét chéo trong ô ký rộng 320. */
async function sign() {
  const pad = screen.getByLabelText('Ô ký của người nhận')
  const at = (locationX: number, locationY: number) => ({ nativeEvent: { locationX, locationY } })
  await fireEvent(pad, 'layout', { nativeEvent: { layout: { x: 0, y: 0, width: 320, height: 144 } } })
  await fireEvent(pad, 'responderGrant', at(40, 40))
  await fireEvent(pad, 'responderMove', at(160, 100))
  await fireEvent(pad, 'responderRelease', at(160, 100))
}

const savedDraft = (save: jest.SpyInstance) => save.mock.calls[0]?.[2] as { photos: string[]; signature: string | null; recipientName: string }

test('chỉ có nút khi xe đã tới điểm', async () => {
  await departLoadedTrip({ arrive: false })
  await renderTrip()
  await press('Đã đến điểm 1')
  expect(await screen.findByRole('button', { name: OPEN })).toBeOnTheScreen()
})

test('xe chưa tới điểm: không có nút', async () => {
  await departLoadedTrip({ arrive: false })
  await renderTrip()
  expect(await screen.findByRole('button', { name: 'Đã đến điểm 1' })).toBeOnTheScreen()
  expect(screen.queryByRole('button', { name: OPEN })).toBeNull()
})

test('máy chủ chưa bật: không có nút, hoàn tất điểm không nhắc gì', async () => {
  jest.spyOn(driverApi, 'fetchSupport').mockResolvedValue({ deliveryProof: false, offlineReplay: false })
  await departLoadedTrip({ arrive: true })
  await renderTrip()
  expect(await screen.findByRole('button', { name: 'Báo sự cố' })).toBeOnTheScreen()
  expect(screen.queryByRole('button', { name: OPEN })).toBeNull()
})

test('chụp, chọn, xoá ảnh, ký, nhập tên rồi lưu: gửi đúng bộ, tờ đóng, màn nói đã lưu gì', async () => {
  const save = jest.spyOn(proofApi.driverProofApi(), 'saveProof')
  await openSheet()
  const submit = screen.getByRole('button', { name: 'Lưu' })
  expect(submit).toBeDisabled()

  take.mockResolvedValueOnce({ kind: 'photo', dataUrl: photo(1) })
  await press('Chụp ảnh')
  expect(await screen.findByText('1/3 ảnh')).toBeOnTheScreen()
  pick.mockResolvedValueOnce([photo(2), photo(3)])
  await press('Chọn từ thư viện')
  expect(await screen.findByText('3/3 ảnh')).toBeOnTheScreen()
  expect(pick).toHaveBeenCalledWith(2)
  expect(screen.getByRole('button', { name: 'Chụp ảnh' })).toBeDisabled()
  await press('Xoá ảnh 2')
  expect(await screen.findByText('2/3 ảnh')).toBeOnTheScreen()

  await sign()
  await fireEvent.changeText(screen.getByLabelText('Tên người nhận'), 'Chị Hoa')
  await fireEvent.press(submit)

  expect(await screen.findByText('Đã lưu: 2 ảnh · chữ ký · người nhận Chị Hoa')).toBeOnTheScreen()
  expect(screen.queryByRole('header', { name: TITLE })).toBeNull()
  const draft = savedDraft(save)
  expect(draft.photos).toEqual([photo(1), photo(3)])
  expect(draft.signature).toMatch(/^data:image\/png;base64,iVBORw0KGgo/)
  expect(draft.recipientName).toBe('Chị Hoa')
  expect(save.mock.calls[0]?.slice(0, 2)).toEqual([LOADED_TRIP, expect.objectContaining({ number: 1 })])
})

test('ký lại xoá chữ ký; chỉ có tên người nhận thì chưa lưu được', async () => {
  await openSheet()
  // Nút giữ chỗ từ đầu: hiện ra sau nét đầu thì ô ký nhảy, nét thứ hai rơi ra ngoài ô
  expect(screen.getByRole('button', { name: 'Ký lại' })).toBeDisabled()
  await sign()
  await waitFor(() => expect(screen.getByRole('button', { name: 'Ký lại' })).toBeEnabled())
  expect(screen.getByRole('button', { name: 'Lưu' })).toBeEnabled()
  await press('Ký lại')
  await fireEvent.changeText(screen.getByLabelText('Tên người nhận'), 'Chị Hoa')
  await waitFor(() => expect(screen.getByRole('button', { name: 'Lưu' })).toBeDisabled())
  expect(screen.getByRole('button', { name: 'Ký lại' })).toBeDisabled()
})

test('chưa cho dùng camera: nói rõ, vẫn chọn được từ thư viện', async () => {
  await openSheet()
  take.mockResolvedValueOnce({ kind: 'denied' })
  await press('Chụp ảnh')
  expect(await screen.findByText(/^LoadMaster chưa được dùng camera/)).toBeOnTheScreen()
  take.mockRejectedValueOnce(new Error('hỏng'))
  await press('Chụp ảnh')
  expect(await screen.findByText('Không đọc được ảnh. Vui lòng thử lại.')).toBeOnTheScreen()
})

test('máy chủ từ chối: tờ giữ nguyên ảnh và nói lý do', async () => {
  jest.spyOn(proofApi.driverProofApi(), 'saveProof').mockRejectedValueOnce(new ApiError('DELIVERY_PROOF_FILE_TOO_LARGE'))
  await openSheet()
  take.mockResolvedValueOnce({ kind: 'photo', dataUrl: photo(1) })
  await press('Chụp ảnh')
  await screen.findByText('1/3 ảnh')
  await press('Lưu')
  expect(await screen.findByText(/^Ảnh hoặc chữ ký quá lớn/)).toBeOnTheScreen()
  expect(screen.getByRole('header', { name: TITLE })).toBeOnTheScreen()
  expect(screen.getByText('1/3 ảnh')).toBeOnTheScreen()
})

test('đóng tờ rồi mở lại vẫn còn bản nháp; đã lưu thì mở ra bản mới kèm câu thay bộ cũ', async () => {
  await openSheet()
  take.mockResolvedValueOnce({ kind: 'photo', dataUrl: photo(1) })
  await press('Chụp ảnh')
  await screen.findByText('1/3 ảnh')
  await press('Huỷ')
  await press(OPEN)
  expect(await screen.findByText('1/3 ảnh')).toBeOnTheScreen()
  expect(screen.queryByText(/thay toàn bộ/)).toBeNull()
  await press('Lưu')
  expect(await screen.findByText('Đã lưu: 1 ảnh')).toBeOnTheScreen()

  await press(OPEN)
  expect(await screen.findByText('0/3 ảnh')).toBeOnTheScreen()
  expect(screen.getByText('Lưu lần nữa sẽ thay toàn bộ ảnh và chữ ký đã lưu của điểm này.')).toBeOnTheScreen()
})

test('hoàn tất điểm: chưa có bằng chứng thì nhắc nhưng không chặn', async () => {
  await departLoadedTrip({ arrive: true })
  for (const label of await labelsAt(1)) await getMockDb().confirmUnloadByQr(LOADED_TRIP, 1, label.qrToken, 'QR')
  await renderTrip()
  await press('Hoàn tất điểm giao')
  const note = 'Chưa có ảnh hay chữ ký của người nhận — vẫn hoàn tất được.'
  expect(await screen.findByText(note)).toBeOnTheScreen()
  expect(screen.getByRole('button', { name: 'Hoàn tất' })).toBeEnabled()
})
