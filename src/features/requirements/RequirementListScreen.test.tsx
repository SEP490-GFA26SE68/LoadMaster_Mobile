import { configure, fireEvent, screen, waitFor } from '@testing-library/react-native'

import { resetMockDb } from '@/data/mock-db'
import { resetNativeMocks, router } from '@/test/native-mocks'
import { MANAGER_EMAIL, renderOfficeScreen } from '@/test/office-flow'
import { clearStored } from '@/test/render'

import { RequirementListScreen } from './RequirementListScreen'

/* Danh sách yêu cầu giao của quản lý công ty trên seed của Long Bình. */

configure({ asyncUtilTimeout: 5000 })

beforeEach(() => {
  resetMockDb()
  clearStored()
  resetNativeMocks()
})

const open = () => renderOfficeScreen(<RequirementListScreen />, { email: MANAGER_EMAIL })
const cards = () => screen.queryAllByRole('button', { name: /^REQ-/ })
const ids = () => cards().map((card) => String(card.props.accessibilityLabel).split(', ')[0])

test('mỗi yêu cầu đọc đủ điểm đến, trạng thái, ưu tiên, hạn, số kiện; chạm mở chi tiết', async () => {
  await open()
  const card = await screen.findByRole('button', { name: /^REQ-002, .*, Chờ xếp chuyến, Ưu tiên: Cao, Hạn 17:00 \d{2}\/\d{2}\/\d{4}, 2 kiện$/ })
  await fireEvent.press(card)
  expect(router.push).toHaveBeenCalledWith({ pathname: '/company-requirements/[requirementId]', params: { requirementId: 'REQ-002' } })
})

test('chỉ xem: không có nút tạo, sửa, xoá hay đưa vào chuyến', async () => {
  await open()
  await screen.findAllByRole('button', { name: /^REQ-/ })
  for (const name of [/tạo/i, /sửa/i, /xoá/i, /đưa vào chuyến/i, /gia hạn/i]) expect(screen.queryByRole('button', { name })).toBeNull()
})

test('lọc theo trạng thái và ưu tiên; không khớp thì nói rõ, Xoá lọc đưa danh sách về', async () => {
  await open()
  await screen.findAllByRole('button', { name: /^REQ-/ })
  const all = ids().length
  await fireEvent.press(screen.getByRole('tab', { name: 'Khẩn' }))
  expect(await screen.findByRole('button', { name: /^REQ-003, / })).toBeOnTheScreen()
  expect(ids()).not.toContain('REQ-002')
  await fireEvent.press(screen.getByRole('tab', { name: 'Giao thiếu' }))
  expect(await screen.findByText('Không có kết quả khớp bộ lọc')).toBeOnTheScreen()
  await fireEvent.press(screen.getByRole('button', { name: 'Xoá lọc' }))
  expect((await screen.findAllByRole('button', { name: /^REQ-/ })).length).toBe(all)
})

test('tìm bỏ dấu', async () => {
  await open()
  await screen.findAllByRole('button', { name: /^REQ-/ })
  await fireEvent.changeText(screen.getByLabelText('Tìm yêu cầu giao'), 'hang gom')
  await waitFor(() => expect(ids()).toEqual(['REQ-002']))
})
