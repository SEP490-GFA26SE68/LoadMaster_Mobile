import { configure, fireEvent, screen, waitFor } from '@testing-library/react-native'

import { ApiError } from '@/data/http'
import { resetMockDb } from '@/data/mock-db'
import { resetNativeMocks, router } from '@/test/native-mocks'
import { clearStored } from '@/test/render'
import { renderWarehouseScreen } from '@/test/warehouse-flow'

import { fetchTypes } from './package-types-api'
import type { PackageTypeItem } from './package-types-model'
import { PackageTypeListScreen } from './PackageTypeListScreen'

/* Danh mục loại kiện trên seed của Long Bình. */

jest.mock('./package-types-api', () => {
  const actual = jest.requireActual<typeof import('./package-types-api')>('./package-types-api')
  return { ...actual, fetchTypes: jest.fn(actual.fetchTypes) }
})

configure({ asyncUtilTimeout: 5000 })

beforeEach(() => {
  resetMockDb()
  clearStored()
  resetNativeMocks()
})

const SERVER_TYPE: PackageTypeItem = {
  id: '5',
  code: 'BOX-L',
  name: 'Thùng lớn',
  lengthCm: 60,
  widthCm: 40,
  heightCm: 50,
  weightKg: 18.5,
  maxStackWeightKg: 0,
  fragile: true,
  rotationAllowed: true,
  axes: { x: false, y: false, z: false },
}

const show = () => renderWarehouseScreen(<PackageTypeListScreen />)
const search = (text: string) => fireEvent.changeText(screen.getByLabelText('Tìm loại kiện'), text)

test('mỗi loại đọc đủ tên, kích thước, khối lượng, luật xếp; chạm mở form sửa', async () => {
  await show()
  expect(screen.getByRole('header', { name: 'Loại kiện' })).toBeOnTheScreen()
  const card = await screen.findByRole('button', { name: 'Thùng nước suối 24 chai, 50 × 35 × 25 cm · 13 kg, Tải trên tối đa 60 kg, Cho xoay' })
  await fireEvent.press(card)
  expect(router.push).toHaveBeenCalledWith({ pathname: '/company-packages/types/[typeId]', params: { typeId: 'PT-001' } })
})

test('loại của máy chủ đọc thêm mã, không đặt gì lên trên, không xoay, dễ vỡ', async () => {
  jest.mocked(fetchTypes).mockResolvedValueOnce({ items: [SERVER_TYPE], nextPage: null })
  await show()
  expect(
    await screen.findByRole('button', {
      name: 'Thùng lớn, BOX-L, 60 × 40 × 50 cm · 18,5 kg, Không đặt gì lên trên, Không cho xoay, Dễ vỡ',
    }),
  ).toBeOnTheScreen()
})

test('loại chưa có tải trên tối đa thì thẻ nói không giới hạn, không nói 0 kg', async () => {
  jest.mocked(fetchTypes).mockResolvedValueOnce({ items: [{ ...SERVER_TYPE, fragile: false, maxStackWeightKg: null }], nextPage: null })
  await show()
  expect(await screen.findByRole('button', { name: /, Không giới hạn tải trên, Không cho xoay$/ })).toBeOnTheScreen()
})

test('tìm bỏ dấu; không khớp thì nói rõ, Xoá lọc đưa danh sách về', async () => {
  await show()
  await screen.findByRole('button', { name: /^Thùng nước suối 24 chai, / })
  await search('mi an lien')
  await waitFor(() => expect(screen.queryByRole('button', { name: /^Thùng nước suối 24 chai, / })).toBeNull())
  expect(await screen.findByRole('button', { name: /^Thùng mì ăn liền 30 gói, / })).toBeOnTheScreen()
  await search('khong co loai nay')
  expect(await screen.findByText('Không có kết quả khớp bộ lọc')).toBeOnTheScreen()
  await fireEvent.press(screen.getByRole('button', { name: 'Xoá lọc' }))
  expect(await screen.findByRole('button', { name: /^Thùng nước suối 24 chai, / })).toBeOnTheScreen()
})

test('thêm loại kiện là nút chính; nút quay lại về màn trước', async () => {
  await show()
  await fireEvent.press(await screen.findByRole('button', { name: 'Thêm loại kiện' }))
  expect(router.push).toHaveBeenCalledWith('/company-packages/types/new')
  await fireEvent.press(screen.getByRole('button', { name: 'Quay lại' }))
  expect(router.back).toHaveBeenCalledTimes(1)
})

test('chưa có loại nào thì nói cách bắt đầu', async () => {
  jest.mocked(fetchTypes).mockResolvedValueOnce({ items: [], nextPage: null })
  await show()
  expect(await screen.findByText('Chưa có loại kiện nào.')).toBeOnTheScreen()
})

test('đọc lỗi thì có nút thử lại', async () => {
  jest.mocked(fetchTypes).mockRejectedValueOnce(new ApiError('NETWORK_ERROR', {}))
  await show()
  await fireEvent.press(await screen.findByRole('button', { name: 'Thử lại' }))
  expect(await screen.findByRole('button', { name: /^Thùng nước suối 24 chai, / })).toBeOnTheScreen()
})
