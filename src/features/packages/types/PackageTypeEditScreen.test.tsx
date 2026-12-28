import { configure, fireEvent, screen, waitFor } from '@testing-library/react-native'

import { ApiError } from '@/data/http'
import { getMockDb, resetMockDb } from '@/data/mock-db'
import { resetNativeMocks, router } from '@/test/native-mocks'
import { clearStored } from '@/test/render'
import { renderWarehouseScreen } from '@/test/warehouse-flow'

import { deleteType, fetchType, packageTypesCapabilities, updateType } from './package-types-api'
import type { PackageTypeItem } from './package-types-model'
import { PackageTypeEditScreen } from './PackageTypeEditScreen'

/* Sửa, xoá loại kiện: kho mẫu đi thật; phần riêng của máy chủ thay bằng bản giả. */

jest.mock('./package-types-api', () => {
  const actual = jest.requireActual<typeof import('./package-types-api')>('./package-types-api')
  return {
    ...actual,
    packageTypesCapabilities: jest.fn(actual.packageTypesCapabilities),
    fetchType: jest.fn(actual.fetchType),
    updateType: jest.fn(actual.updateType),
    deleteType: jest.fn(actual.deleteType),
  }
})

configure({ asyncUtilTimeout: 5000 })

beforeEach(() => {
  resetMockDb()
  clearStored()
  resetNativeMocks()
  const actual = jest.requireActual<typeof import('./package-types-api')>('./package-types-api')
  jest.mocked(packageTypesCapabilities).mockImplementation(actual.packageTypesCapabilities)
  jest.mocked(fetchType).mockImplementation(actual.fetchType)
})

const show = (id = 'PT-001') => renderWarehouseScreen(<PackageTypeEditScreen typeId={id} />)
const save = () => fireEvent.press(screen.getByRole('button', { name: 'Lưu thay đổi' }))
const openDelete = async () => fireEvent.press(await screen.findByRole('button', { name: 'Xoá loại kiện' }))
/** Nút trong hộp hỏi đứng sau nút của form. */
const confirmDelete = async () => fireEvent.press((await screen.findAllByRole('button', { name: 'Xoá loại kiện' })).at(-1)!)

test('mở với dữ liệu đang lưu; lưu xong thì về danh mục', async () => {
  await show()
  expect(await screen.findByRole('header', { name: 'Sửa Thùng nước suối 24 chai' })).toBeOnTheScreen()
  expect(screen.getByLabelText('Tên loại kiện')).toHaveDisplayValue('Thùng nước suối 24 chai')
  expect(screen.getByLabelText('Tải trên tối đa (kg)')).toHaveDisplayValue('60')
  await fireEvent.changeText(screen.getByLabelText('Tên loại kiện'), 'Thùng nước suối 12 chai')
  await save()
  await waitFor(() => expect(router.back).toHaveBeenCalledTimes(1))
  expect((await getMockDb().getPackageType('PT-001')).name).toBe('Thùng nước suối 12 chai')
})

test('xoá hỏi lại; loại chưa kiện nào dùng thì xoá rồi về danh mục', async () => {
  const made = await getMockDb().createPackageType({
    name: 'Thùng bỏ',
    lengthCm: 50,
    widthCm: 40,
    heightCm: 30,
    weightKg: 5,
    fragilityLevel: 'NONE',
    allowedOrientations: ['LWH'],
    keepUpright: false,
    stackable: true,
    maxTopLoadKg: 20,
  })
  await show(made.id)
  await openDelete()
  expect(await screen.findByText('Xoá loại kiện Thùng bỏ?')).toBeOnTheScreen()
  await fireEvent.press(screen.getByRole('button', { name: 'Huỷ' }))
  expect(deleteType).not.toHaveBeenCalled()
  await openDelete()
  await confirmDelete()
  await waitFor(() => expect(router.back).toHaveBeenCalledTimes(1))
  expect((await getMockDb().listPackageTypes()).some((item) => item.id === made.id)).toBe(false)
})

test('loại còn kiện dùng: hộp hỏi nói vì sao không xoá được', async () => {
  jest.mocked(deleteType).mockRejectedValueOnce(new ApiError('PACKAGE_TYPE_STILL_USED', { status: 409 }))
  await show()
  await openDelete()
  await confirmDelete()
  expect(await screen.findByText('Loại kiện này còn kiện dùng nên không xoá được.')).toBeOnTheScreen()
  expect(router.back).not.toHaveBeenCalled()
})

test('kho từ chối thì nói lý do và giữ chữ đang nhập', async () => {
  jest.mocked(updateType).mockRejectedValueOnce(new ApiError('UNAUTHORIZED', { status: 403 }))
  await show()
  await fireEvent.changeText(await screen.findByLabelText('Tên loại kiện'), 'Tên mới')
  await save()
  expect(await screen.findByText('Bạn không có quyền làm việc này.')).toBeOnTheScreen()
  expect(screen.getByLabelText('Tên loại kiện')).toHaveDisplayValue('Tên mới')
  expect(router.back).not.toHaveBeenCalled()
})

test('không đọc được loại thì có nút thử lại', async () => {
  jest.mocked(fetchType).mockRejectedValueOnce(new ApiError('NOT_FOUND', { status: 404 }))
  await show()
  await fireEvent.press(await screen.findByRole('button', { name: 'Thử lại' }))
  expect(await screen.findByLabelText('Tên loại kiện')).toBeOnTheScreen()
})

test('máy chủ: bỏ trống tải trên đã lưu thì xoá số đó, loại thành không giới hạn', async () => {
  const item: PackageTypeItem = {
    id: '5',
    code: 'BOX-L',
    name: 'Thùng lớn',
    lengthCm: 60,
    widthCm: 40,
    heightCm: 50,
    weightKg: 18.5,
    maxStackWeightKg: 40,
    fragile: false,
    rotationAllowed: false,
    axes: { x: false, y: true, z: true },
  }
  jest.mocked(packageTypesCapabilities).mockReturnValue({ codes: true, rotationAxes: true, wholeCentimetres: true })
  jest.mocked(fetchType).mockResolvedValue(item)
  jest.mocked(updateType).mockResolvedValueOnce({ ...item, maxStackWeightKg: null })
  await show('5')
  expect(await screen.findByLabelText('Mã loại kiện')).toHaveDisplayValue('BOX-L')
  expect(screen.getByRole('switch', { name: 'Cho phép xoay kiện' })).not.toBeChecked()
  await fireEvent.changeText(screen.getByLabelText('Tải trên tối đa (kg)'), '')
  await save()
  await waitFor(() => expect(router.back).toHaveBeenCalledTimes(1))
  expect(jest.mocked(updateType).mock.lastCall).toEqual(['5', expect.objectContaining({ maxStackWeightKg: null, clearFields: ['maxStackingWeightKg'] })])
})
