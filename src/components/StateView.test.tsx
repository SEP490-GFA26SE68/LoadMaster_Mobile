import { screen } from '@testing-library/react-native'
import { AccessibilityInfo } from 'react-native'

import { renderApp } from '@/test/render'

import { LoadingState } from './StateView'

afterEach(() => jest.restoreAllMocks())

const skeleton = () => screen.queryByTestId('skeleton', { includeHiddenElements: true })

test('mặc định là vòng quay kèm chữ, không khung xương', async () => {
  await renderApp(<LoadingState label="Đang tải chuyến" />)
  expect(screen.getByRole('progressbar', { name: 'Đang tải chuyến' })).toBeOnTheScreen()
  expect(screen.getByText('Đang tải chuyến')).toBeOnTheScreen()
  expect(skeleton()).toBeNull()
})

test.each(['list', 'detail'] as const)('dạng %s: khung xương; trình đọc màn hình chỉ nghe một mục "đang tải"', async (shape) => {
  await renderApp(<LoadingState label="Đang tải chuyến" shape={shape} />)
  expect(screen.getAllByRole('progressbar')).toHaveLength(1)
  expect(screen.getByRole('progressbar', { name: 'Đang tải chuyến' })).toBeOnTheScreen()
  expect(skeleton()).toBeTruthy()
  // Khung xương thay chữ trên màn: chữ chỉ còn là tên của mục
  expect(screen.queryByText('Đang tải chuyến', { includeHiddenElements: true })).toBeNull()
})

test('máy bật giảm chuyển động thì khung xương đứng yên', async () => {
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true)
  await renderApp(<LoadingState shape="list" />)
  expect(await screen.findByTestId('skeleton-still', { includeHiddenElements: true })).toBeTruthy()
})
