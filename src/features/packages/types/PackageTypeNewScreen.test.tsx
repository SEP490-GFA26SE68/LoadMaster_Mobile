import { configure, fireEvent, screen } from '@testing-library/react-native'

import { ApiError } from '@/data/http'
import { getMockDb, resetMockDb } from '@/data/mock-db'
import { resetNativeMocks, router } from '@/test/native-mocks'
import { clearStored } from '@/test/render'
import { renderWarehouseScreen } from '@/test/warehouse-flow'

import { createType, packageTypesCapabilities } from './package-types-api'
import type { PackageTypesCapabilities } from './package-types-model'
import { PackageTypeNewScreen } from './PackageTypeNewScreen'

/* Thêm loại kiện: kho mẫu đi thật; trường riêng của máy chủ bật bằng bản giả. */

jest.mock('./package-types-api', () => {
  const actual = jest.requireActual<typeof import('./package-types-api')>('./package-types-api')
  return { ...actual, packageTypesCapabilities: jest.fn(actual.packageTypesCapabilities), createType: jest.fn(actual.createType) }
})

configure({ asyncUtilTimeout: 5000 })

const SERVER: PackageTypesCapabilities = { codes: true, rotationAxes: true, wholeCentimetres: true }

beforeEach(() => {
  resetMockDb()
  clearStored()
  resetNativeMocks()
  const actual = jest.requireActual<typeof import('./package-types-api')>('./package-types-api')
  jest.mocked(packageTypesCapabilities).mockImplementation(actual.packageTypesCapabilities)
  jest.mocked(createType).mockImplementation(actual.createType)
})

const show = () => renderWarehouseScreen(<PackageTypeNewScreen />)
const type = (label: string, text: string) => fireEvent.changeText(screen.getByLabelText(label), text)
const add = () => fireEvent.press(screen.getByRole('button', { name: 'Thêm loại kiện' }))

async function fill() {
  await type('Tên loại kiện', 'Thùng thử')
  await type('Dài (cm)', '60')
  await type('Rộng (cm)', '40')
  await type('Cao (cm)', '30')
  await type('Khối lượng một kiện (kg)', '12,5')
  await type('Tải trên tối đa (kg)', '36')
}

test('thêm xong thì nói tên vừa ghi, thêm tiếp được', async () => {
  await show()
  await fill()
  await fireEvent.press(screen.getByRole('switch', { name: 'Hàng dễ vỡ' }))
  await add()
  expect(await screen.findByText('Đã thêm loại kiện Thùng thử')).toBeOnTheScreen()
  expect((await getMockDb().listPackageTypes()).find((item) => item.name === 'Thùng thử')).toMatchObject({
    lengthCm: 60,
    widthCm: 40,
    heightCm: 30,
    weightKg: 12.5,
    maxStackWeightKg: 36,
    fragile: true,
    rotationAllowed: true,
  })
  await fireEvent.press(screen.getByRole('button', { name: 'Thêm loại kiện khác' }))
  expect(screen.getByLabelText('Tên loại kiện')).toHaveDisplayValue('')
})

test('sau khi thêm, về danh mục loại kiện', async () => {
  await show()
  await fill()
  await add()
  await fireEvent.press(await screen.findByRole('button', { name: 'Về loại kiện' }))
  expect(router.back).toHaveBeenCalledTimes(1)
})

test('ô tải trên để trống thì thêm được, loại không giới hạn tải trên', async () => {
  await show()
  await fill()
  await type('Tải trên tối đa (kg)', '')
  expect(screen.getByText('Để trống là không giới hạn; 0 là không đặt gì lên trên.')).toBeOnTheScreen()
  await add()
  expect(await screen.findByText('Đã thêm loại kiện Thùng thử')).toBeOnTheScreen()
  expect(jest.mocked(createType).mock.lastCall?.[0]).toMatchObject({ maxStackWeightKg: null })
})

test('ô sai báo ngay dưới ô, chân màn nói còn ô chưa đúng, không gửi gì', async () => {
  await show()
  await add()
  expect(await screen.findByText('Còn ô chưa đúng. Xem các ô có câu báo đỏ.')).toBeOnTheScreen()
  expect(screen.getByText('Nhập tên loại kiện.')).toBeOnTheScreen()
  expect(createType).not.toHaveBeenCalled()
})

test('kho mẫu không có mã loại, từng trục xoay', async () => {
  await show()
  expect(screen.queryByLabelText('Mã loại kiện')).toBeNull()
  expect(screen.queryByRole('switch', { name: 'Cho phép xoay trục X' })).toBeNull()
})

test('máy chủ có mã loại; từng trục xoay chỉ khi cho xoay', async () => {
  jest.mocked(packageTypesCapabilities).mockReturnValue(SERVER)
  jest.mocked(createType).mockImplementation((fields) => Promise.resolve({ ...fields, id: '9' }))
  await show()
  await fill()
  await type('Mã loại kiện', 'BOX-T')
  expect(screen.queryByLabelText(/Sức chịu nén/)).toBeNull()
  await fireEvent.press(screen.getByRole('switch', { name: 'Cho phép xoay trục X' }))
  await fireEvent.press(screen.getByRole('switch', { name: 'Cho phép xoay kiện' }))
  expect(screen.queryByRole('switch', { name: 'Cho phép xoay trục X' })).toBeNull()
  expect(screen.getByText('Kiện chỉ đặt theo hướng gốc.')).toBeOnTheScreen()
  await fireEvent.press(screen.getByRole('switch', { name: 'Cho phép xoay kiện' }))
  expect(screen.getByRole('switch', { name: 'Cho phép xoay trục X' })).not.toBeChecked()
  await add()
  expect(await screen.findByText('Đã thêm loại kiện Thùng thử')).toBeOnTheScreen()
  expect(jest.mocked(createType).mock.calls[0]?.[0]).toMatchObject({
    code: 'BOX-T',
    rotationAllowed: true,
    axes: { x: false, y: true, z: true },
  })
})

test('mã loại đã có thì nói lý do và giữ chữ đang nhập', async () => {
  jest.mocked(packageTypesCapabilities).mockReturnValue(SERVER)
  jest.mocked(createType).mockRejectedValueOnce(new ApiError('PACKAGE_TYPE_CODE_ALREADY_EXISTS', { status: 409 }))
  await show()
  await fill()
  await type('Mã loại kiện', 'BOX-L')
  await add()
  expect(await screen.findByText('Mã loại kiện này đã có. Nhập mã khác.')).toBeOnTheScreen()
  expect(screen.getByLabelText('Mã loại kiện')).toHaveDisplayValue('BOX-L')
})
