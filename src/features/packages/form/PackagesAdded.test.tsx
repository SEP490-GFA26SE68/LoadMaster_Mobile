import { configure, fireEvent, screen } from '@testing-library/react-native'

import { resetMockDb } from '@/data/mock-db'
import { resetNativeMocks } from '@/test/native-mocks'
import { clearStored } from '@/test/render'
import { renderWarehouseScreen } from '@/test/warehouse-flow'

import { fetchLabels, packagesCapabilities } from '../packages-api'
import { MAX_LABELS, type PackageItem, type PackagesCapabilities } from '../packages-model'

import { PackagesAdded } from './PackagesAdded'

/* Sau khi thêm kiện: in nhãn các kiện vừa thêm khi nguồn dựng được nhãn. */

jest.mock('../packages-api', () => {
  const actual = jest.requireActual<typeof import('../packages-api')>('../packages-api')
  return { ...actual, packagesCapabilities: jest.fn(), fetchLabels: jest.fn() }
})

configure({ asyncUtilTimeout: 5000 })

const CAPABILITIES: PackagesCapabilities = {
  statuses: ['IMPORTED'],
  flags: [],
  tripLinks: false,
  requirementLinks: true,
  requiresRequirement: true,
  cargoNotes: true,
  labels: true,
  editableStatuses: ['IMPORTED'],
}

const made = (count: number): readonly PackageItem[] =>
  Array.from({ length: count }, (_, index) => ({
    id: String(index + 1),
    packageCode: `KHO-${index + 1}`,
    name: null,
    lengthCm: 60,
    widthCm: 40,
    heightCm: 40,
    weightKg: 12,
    handlingClass: 'STANDARD',
    destination: 'Kho Sóng Thần',
    status: 'IMPORTED',
    flags: [],
    typeName: null,
    customerName: null,
    requirementId: null,
  }))

const onAgain = jest.fn()
const back = jest.fn()
const show = (count: number) => renderWarehouseScreen(<PackagesAdded items={made(count)} onAgain={onAgain} back={back} />)

beforeEach(() => {
  resetMockDb()
  clearStored()
  resetNativeMocks()
  jest.mocked(packagesCapabilities).mockReturnValue(CAPABILITIES)
})

test('in nhãn đúng các kiện vừa thêm; thêm tiếp và về kho kiện vẫn ở đó', async () => {
  jest.mocked(fetchLabels).mockResolvedValue(new Uint8Array([37, 80, 68, 70]))
  await show(2)
  await fireEvent.press(await screen.findByRole('button', { name: 'In nhãn (2)' }))
  expect(await screen.findByText('Nhãn đã sẵn sàng')).toBeOnTheScreen()
  expect(fetchLabels).toHaveBeenCalledWith(['1', '2'])
  await fireEvent.press(screen.getByRole('button', { name: 'Đóng' }))
  await fireEvent.press(screen.getByRole('button', { name: 'Thêm kiện khác' }))
  expect(onAgain).toHaveBeenCalledTimes(1)
  await fireEvent.press(screen.getByRole('button', { name: 'Về kho kiện' }))
  expect(back).toHaveBeenCalledTimes(1)
})

test('thêm quá số nhãn của một lần in thì nói in từng phần, không có nút in', async () => {
  await show(MAX_LABELS + 1)
  expect(await screen.findByText('Mỗi lần in tối đa 200 nhãn: về kho kiện, chọn từng phần rồi in.')).toBeOnTheScreen()
  expect(screen.queryByRole('button', { name: /^In nhãn/ })).toBeNull()
})

test('nguồn không dựng được nhãn thì không có nút in và không nhắc gì về nhãn', async () => {
  jest.mocked(packagesCapabilities).mockReturnValue({ ...CAPABILITIES, labels: false })
  await show(MAX_LABELS + 1)
  expect(await screen.findByRole('button', { name: 'Thêm kiện khác' })).toBeOnTheScreen()
  expect(screen.queryByRole('button', { name: /^In nhãn/ })).toBeNull()
  expect(screen.queryByText(/^Mỗi lần in tối đa/)).toBeNull()
})
