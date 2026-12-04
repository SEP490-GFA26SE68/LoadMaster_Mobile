import { act, configure, fireEvent, screen } from '@testing-library/react-native'

import { resetMockDb } from '@/data/mock-db'
import { TripDetailScreen } from '@/features/trips/TripDetailScreen'
import { departLoadedTrip, DRIVER_EMAIL, LOADED_TRIP } from '@/test/driver-flow'
import { resetNativeMocks } from '@/test/native-mocks'
import { DISPATCHER_EMAIL, MANAGER_EMAIL, renderOfficeScreen } from '@/test/office-flow'
import { clearStored, signInAs } from '@/test/render'

import * as proofApi from './proof-api'
import { mockProofApi } from './proof-mock'
import type { ProofDraft } from './proof-model'

/*
 * Thẻ "Bằng chứng giao hàng" ở Chi tiết chuyến của điều phối viên, quản lý công ty: mỗi điểm một dòng — người nhận, ai lưu lúc nào, ảnh và
 * chữ ký thu nhỏ mở được cỡ lớn. Tài xế lưu trước bằng nguồn kho mẫu; văn phòng chỉ xem.
 */

configure({ asyncUtilTimeout: 5000 })

const PHOTO = 'data:image/jpeg;base64,ANH1'
const SECOND_PHOTO = 'data:image/jpeg;base64,ANH2'
const SIGNATURE = 'data:image/png;base64,KY'
const FULL: ProofDraft = { photos: [PHOTO, SECOND_PHOTO], signature: SIGNATURE, recipientName: 'Chị Hoa' }

beforeEach(() => {
  resetMockDb()
  clearStored()
  resetNativeMocks()
})

afterEach(() => jest.restoreAllMocks())

/** Tài xế tới điểm 1 và lưu bằng chứng (hoặc chưa lưu gì). */
async function deliver(draft?: ProofDraft) {
  await signInAs(DRIVER_EMAIL)
  await departLoadedTrip({ arrive: true })
  if (draft !== undefined) await mockProofApi().saveProof(LOADED_TRIP, { number: 1, ref: '1' }, draft)
}

const renderDetail = (email = DISPATCHER_EMAIL) => renderOfficeScreen(<TripDetailScreen tripId={LOADED_TRIP} />, { email })

/** Các thẻ khác của Chi tiết chuyến đọc riêng: chờ chúng xong trong `act` trước khi màn được gỡ. */
const settle = () => act(() => new Promise<void>((resolve) => setTimeout(resolve, 100)))

test('điểm có bằng chứng: người nhận, ai lưu lúc nào, từng ảnh và chữ ký; chạm mở cỡ lớn', async () => {
  await deliver(FULL)
  await renderDetail()
  expect(await screen.findByRole('header', { name: 'Bằng chứng giao hàng' })).toBeOnTheScreen()
  expect(screen.getByText('Người nhận: Chị Hoa')).toBeOnTheScreen()
  expect(screen.getByText(/ lưu lúc \d\d:\d\d \d\d\/\d\d$/)).toBeOnTheScreen()
  expect(await screen.findByRole('button', { name: 'Xem cỡ lớn: Ảnh 1 tại điểm 1' })).toBeOnTheScreen()
  expect(await screen.findByRole('button', { name: 'Xem cỡ lớn: Chữ ký tại điểm 1' })).toBeOnTheScreen()

  await fireEvent.press(await screen.findByRole('button', { name: 'Xem cỡ lớn: Ảnh 2 tại điểm 1' }))
  expect(screen.getByRole('image', { name: 'Ảnh 2 tại điểm 1' })).toHaveProp('source', { uri: SECOND_PHOTO })
  await fireEvent.press(screen.getByRole('button', { name: 'Đóng' }))
  expect(screen.queryByRole('image', { name: 'Ảnh 2 tại điểm 1' })).not.toBeOnTheScreen()
  await settle()
})

test('quản lý công ty cũng xem được; chỉ có chữ ký, không tên người nhận thì không có dòng người nhận', async () => {
  await deliver({ photos: [], signature: SIGNATURE, recipientName: '' })
  await renderDetail(MANAGER_EMAIL)
  expect(await screen.findByRole('button', { name: 'Xem cỡ lớn: Chữ ký tại điểm 1' })).toBeOnTheScreen()
  expect(screen.queryByText(/^Người nhận: /)).not.toBeOnTheScreen()
  expect(screen.queryByRole('button', { name: /Ảnh 1 tại điểm/ })).not.toBeOnTheScreen()
  await settle()
})

test('chưa điểm nào có bằng chứng thì không có thẻ', async () => {
  await deliver()
  await renderDetail()
  expect(await screen.findByText('Tiến trình')).toBeOnTheScreen()
  await settle()
  expect(screen.queryByText('Bằng chứng giao hàng')).not.toBeOnTheScreen()
})

test('một ảnh tải lỗi thì tải lại đúng ảnh đó', async () => {
  await deliver({ photos: [PHOTO], signature: null, recipientName: '' })
  const source = mockProofApi()
  const fetchProofFile = jest.fn(source.fetchProofFile).mockRejectedValueOnce(new Error('mạng'))
  jest.spyOn(proofApi, 'tripProofApi').mockReturnValue({ ...source, fetchProofFile })
  await renderDetail()
  await fireEvent.press(await screen.findByRole('button', { name: 'Tải lại Ảnh 1 tại điểm 1' }))
  expect(await screen.findByRole('button', { name: 'Xem cỡ lớn: Ảnh 1 tại điểm 1' })).toBeOnTheScreen()
  expect(fetchProofFile).toHaveBeenCalledTimes(2)
  await settle()
})

test('đọc bằng chứng lỗi thì nói rõ, không giấu', async () => {
  await deliver(FULL)
  jest.spyOn(proofApi, 'tripProofApi').mockReturnValue({ ...mockProofApi(), fetchTripProofs: () => Promise.reject(new Error('mạng')) })
  await renderDetail()
  expect(await screen.findByText('Chưa tải được bằng chứng giao hàng.')).toBeOnTheScreen()
  await settle()
})
