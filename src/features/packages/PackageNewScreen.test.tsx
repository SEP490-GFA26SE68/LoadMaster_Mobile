import { configure, fireEvent, screen, waitFor, within } from '@testing-library/react-native'

import { ApiError } from '@/data/http'
import { getMockDb, resetMockDb } from '@/data/mock-db'
import { createFormatter } from '@/lib/format'
import { resetNativeMocks, router } from '@/test/native-mocks'
import { clearStored } from '@/test/render'
import { renderWarehouseScreen } from '@/test/warehouse-flow'

import { createPackages, fetchPendingRequirements, packagesCapabilities } from './packages-api'
import { PackageNewScreen } from './PackageNewScreen'
import type { PackagesCapabilities, PendingRequirement } from './packages-model'

/* Thêm kiện: kho mẫu đi thật; phần riêng của máy chủ (yêu cầu giao, tên hàng, luật xếp) thay bằng bản giả. */

jest.mock('./packages-api', () => {
  const actual = jest.requireActual<typeof import('./packages-api')>('./packages-api')
  return {
    ...actual,
    packagesCapabilities: jest.fn(actual.packagesCapabilities),
    fetchPendingRequirements: jest.fn(actual.fetchPendingRequirements),
    createPackages: jest.fn(actual.createPackages),
  }
})

configure({ asyncUtilTimeout: 5000 })

beforeEach(() => {
  resetMockDb()
  clearStored()
  resetNativeMocks()
})

const SERVER: PackagesCapabilities = {
  statuses: ['IMPORTED'],
  flags: [],
  tripLinks: false,
  requirementLinks: true,
  requiresRequirement: true,
  cargoNotes: true,
  labels: true,
  editableStatuses: ['IMPORTED', 'ASSIGNED'],
}

const REQUIREMENTS: readonly PendingRequirement[] = [
  { id: '31', customerName: 'Điện máy Xanh', destination: 'KCN Amata, Biên Hoà', deadline: null, expectedCount: 10, receivedCount: 4 },
  { id: '32', customerName: null, destination: 'Kho Sóng Thần', deadline: null, expectedCount: null, receivedCount: 2 },
]

const AMATA = '#31 · KCN Amata, Biên Hoà'
const SONG_THAN = '#32 · Kho Sóng Thần'

function fromServer(requirements: readonly PendingRequirement[] = REQUIREMENTS) {
  jest.mocked(packagesCapabilities).mockReturnValue(SERVER)
  jest.mocked(fetchPendingRequirements).mockResolvedValue(requirements)
}

afterEach(() => {
  const actual = jest.requireActual<typeof import('./packages-api')>('./packages-api')
  jest.mocked(packagesCapabilities).mockImplementation(actual.packagesCapabilities)
  jest.mocked(fetchPendingRequirements).mockImplementation(actual.fetchPendingRequirements)
})

async function show() {
  await renderWarehouseScreen(<PackageNewScreen />)
  await screen.findByRole('button', { name: 'Thêm kiện' })
}

const type = (label: string, text: string) => fireEvent.changeText(screen.getByLabelText(label), text)
const submit = () => fireEvent.press(screen.getByRole('button', { name: 'Thêm kiện' }))

async function fill() {
  await type('Mã kiện', 'KHO-01')
  await type('Dài (cm)', '60')
  await type('Rộng (cm)', '40,5')
  await type('Cao (cm)', '40')
  await type('Khối lượng một kiện (kg)', '12')
  await type('Điểm đến', 'KCN Amata, Biên Hoà')
}

async function pick(field: string | RegExp, choice: string | RegExp) {
  await fireEvent.press(await screen.findByRole('button', { name: field }))
  await fireEvent.press(await screen.findByRole('radio', { name: choice }))
}

const stored = async (code: string) => (await getMockDb().listPackages()).find((item) => item.packageCode === code)

test('điền đủ thì kiện vào kho, màn nói mã vừa thêm và mở lại kho kiện được', async () => {
  await show()
  await fill()
  await fireEvent.press(screen.getByRole('radio', { name: 'Dễ vỡ' }))
  await submit()
  expect(await screen.findByRole('header', { name: 'Đã thêm 1 kiện' })).toBeOnTheScreen()
  expect(screen.getByText('KHO-01')).toBeOnTheScreen()
  expect(await stored('KHO-01')).toMatchObject({ lengthCm: 60, widthCm: 40.5, heightCm: 40, weightKg: 12, handlingClass: 'FRAGILE', status: 'IMPORTED' })
  await fireEvent.press(screen.getByRole('button', { name: 'Về kho kiện' }))
  expect(router.back).toHaveBeenCalledTimes(1)
})

test('để trống thì lỗi ở từng ô và một câu ở chân màn, không gửi gì', async () => {
  await show()
  await submit()
  expect(await screen.findByText('Nhập mã kiện.')).toBeOnTheScreen()
  expect(screen.getAllByText('Nhập số lớn hơn 0, tối đa hai chữ số thập phân.')).toHaveLength(4)
  expect(screen.getByText('Nhập điểm đến.')).toBeOnTheScreen()
  expect(screen.getByText('Còn ô chưa đúng. Xem các ô có câu báo đỏ.')).toBeOnTheScreen()
  expect(createPackages).not.toHaveBeenCalled()
})

test('chọn loại kiện: kích thước theo loại, khối lượng điền sẵn; bỏ loại thì nhập lại kích thước', async () => {
  const [carton] = await getMockDb().listPackageTypes()
  if (carton === undefined) throw new Error('seed không có loại kiện')
  const size = createFormatter('vi-VN').dimensions(carton.lengthCm, carton.widthCm, carton.heightCm)
  await show()
  await pick('Loại kiện: Không chọn loại', new RegExp(`^${carton.name}`))
  expect(screen.queryByLabelText('Dài (cm)')).toBeNull()
  expect(screen.getByText(`Kích thước theo loại: ${size}`)).toBeOnTheScreen()
  expect(screen.getByLabelText('Khối lượng một kiện (kg)')).toHaveDisplayValue(String(carton.weightKg))
  await type('Mã kiện', 'KHO-02')
  await type('Điểm đến', 'Kho Sóng Thần')
  await submit()
  await screen.findByRole('header', { name: 'Đã thêm 1 kiện' })
  expect(await stored('KHO-02')).toMatchObject({ packageTypeId: carton.id, lengthCm: carton.lengthCm })
})

test('khối lượng tự nhập thì chọn loại không đổi', async () => {
  const [carton] = await getMockDb().listPackageTypes()
  await show()
  await type('Khối lượng một kiện (kg)', '9')
  await pick('Loại kiện: Không chọn loại', new RegExp(`^${carton?.name ?? ''}`))
  expect(screen.getByLabelText('Khối lượng một kiện (kg)')).toHaveDisplayValue('9')
  await pick(new RegExp(`^Loại kiện: ${carton?.name ?? ''}`), 'Không chọn loại, Nhập kích thước của kiện')
  expect(screen.getByLabelText('Dài (cm)')).toBeOnTheScreen()
})

test('thêm nhiều kiện thì mã đánh số; thêm kiện khác giữ các ô, trừ mã và số kiện', async () => {
  await show()
  await fill()
  await type('Số kiện', '12')
  await submit()
  expect(await screen.findByRole('header', { name: 'Đã thêm 12 kiện' })).toBeOnTheScreen()
  expect(screen.getByText('KHO-01-001')).toBeOnTheScreen()
  expect(screen.queryByText('KHO-01-011')).toBeNull()
  expect(screen.getByText('và 2 kiện khác')).toBeOnTheScreen()
  await fireEvent.press(screen.getByRole('button', { name: 'Thêm kiện khác' }))
  expect(screen.getByLabelText('Mã kiện')).toHaveDisplayValue('')
  expect(screen.getByLabelText('Số kiện')).toHaveDisplayValue('1')
  expect(screen.getByLabelText('Rộng (cm)')).toHaveDisplayValue('40,5')
  expect(screen.getByLabelText('Điểm đến')).toHaveDisplayValue('KCN Amata, Biên Hoà')
})

test('kho mẫu: không có ô yêu cầu giao, tên hàng, ghi chú, luật xếp', async () => {
  await show()
  expect(screen.queryByRole('button', { name: /^Yêu cầu giao/ })).toBeNull()
  for (const label of ['Tên hàng', 'Ghi chú', 'Tải trên tối đa (kg)']) expect(screen.queryByLabelText(label)).toBeNull()
  expect(screen.queryByRole('switch')).toBeNull()
})

describe('máy chủ', () => {
  test('phải chọn yêu cầu giao; chọn thì điểm đến theo yêu cầu, đổi yêu cầu thì đổi theo', async () => {
    fromServer()
    await show()
    await submit()
    expect(await screen.findByText('Chọn yêu cầu giao của kiện.')).toBeOnTheScreen()
    await pick('Yêu cầu giao: Chọn yêu cầu giao', `${AMATA}, Điện máy Xanh · đã có 4 / 10 kiện`)
    expect(screen.getByLabelText('Điểm đến')).toHaveDisplayValue('KCN Amata, Biên Hoà')
    await pick(`Yêu cầu giao: ${AMATA}`, `${SONG_THAN}, đã có 2 kiện`)
    expect(screen.getByLabelText('Điểm đến')).toHaveDisplayValue('Kho Sóng Thần')
    await type('Điểm đến', 'Cổng số 2, Sóng Thần')
    await pick(`Yêu cầu giao: ${SONG_THAN}`, `${AMATA}, Điện máy Xanh · đã có 4 / 10 kiện`)
    expect(screen.getByLabelText('Điểm đến')).toHaveDisplayValue('Cổng số 2, Sóng Thần')
  })

  test('gửi yêu cầu giao, tên hàng, ghi chú và luật xếp', async () => {
    fromServer()
    jest.mocked(createPackages).mockResolvedValueOnce([])
    await show()
    await pick('Yêu cầu giao: Chọn yêu cầu giao', new RegExp(`^${AMATA}`))
    await fill()
    await type('Tên hàng', 'Tủ lạnh 180L')
    await type('Ghi chú', 'Để đứng')
    await fireEvent.press(within(screen.getByLabelText('Luôn giữ thẳng đứng')).getByRole('radio', { name: 'Có' }))
    await fireEvent.press(screen.getByRole('switch', { name: 'Hàng dễ vỡ' }))
    await type('Tải trên tối đa (kg)', '30')
    expect(screen.queryByLabelText('Cho kiện khác đè lên')).toBeNull()
    expect(screen.queryByLabelText('Bắt buộc xếp')).toBeNull()
    await submit()
    await waitFor(() => expect(createPackages).toHaveBeenCalledTimes(1))
    expect(jest.mocked(createPackages).mock.calls[0]?.[0]).toMatchObject({
      requirementId: '31',
      name: 'Tủ lạnh 180L',
      note: 'Để đứng',
      rules: { uprightOnly: true, fragile: true, maxTopLoadKg: 30 },
    })
  })

  test('chọn loại kiện thì tải trên để trống là theo loại; loại dễ vỡ thì nói công tắc không gỡ được', async () => {
    const base = { lengthCm: 50, widthCm: 40, heightCm: 30, weightKg: 5, allowedOrientations: ['LWH' as const], keepUpright: false }
    const db = getMockDb()
    await db.createPackageType({ ...base, name: 'Thùng chịu tải', fragilityLevel: 'NONE', stackable: true, maxTopLoadKg: 20 })
    await db.createPackageType({ ...base, name: 'Thùng ly', fragilityLevel: 'HIGH', stackable: false, maxTopLoadKg: 0 })
    fromServer()
    await show()
    expect(screen.getByText('Để trống là không giới hạn; 0 là không đặt gì lên trên.')).toBeOnTheScreen()
    expect(screen.getByText('Bật thì không đặt gì lên trên kiện này.')).toBeOnTheScreen()
    await pick('Loại kiện: Không chọn loại', /^Thùng chịu tải/)
    expect(screen.getByText(`Để trống là theo loại kiện (${createFormatter('vi-VN').weight(20)}); 0 là không đặt gì lên trên.`)).toBeOnTheScreen()
    await pick(/^Loại kiện: Thùng chịu tải/, /^Thùng ly/)
    expect(screen.getByText('Để trống là theo loại kiện (Không đặt gì lên trên); 0 là không đặt gì lên trên.')).toBeOnTheScreen()
    expect(screen.getByText(/^Loại kiện đang chọn là hàng dễ vỡ/)).toBeOnTheScreen()
  })

  test('không có yêu cầu giao nào chờ thì nói ai tạo', async () => {
    fromServer([])
    await show()
    await fireEvent.press(screen.getByRole('button', { name: 'Yêu cầu giao: Chọn yêu cầu giao' }))
    expect(await screen.findByText(/^Không có yêu cầu giao nào đang chờ\./)).toBeOnTheScreen()
  })

  test('máy chủ từ chối thì nói lý do, giữ nguyên các ô', async () => {
    fromServer()
    jest.mocked(createPackages).mockRejectedValueOnce(new ApiError('UNAUTHORIZED', { status: 403 }))
    await show()
    await pick('Yêu cầu giao: Chọn yêu cầu giao', new RegExp(`^${AMATA}`))
    await fill()
    await submit()
    expect(await screen.findByText('Bạn không có quyền làm việc này.')).toBeOnTheScreen()
    expect(screen.getByLabelText('Mã kiện')).toHaveDisplayValue('KHO-01')
  })
})
