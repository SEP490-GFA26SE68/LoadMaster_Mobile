import { render, screen } from '@testing-library/react-native'

import { colors } from '@/theme/tokens'

import { StopDot } from './StopDot'

test.each([
  [1, colors.onStopDark],
  [4, colors.onStopDark],
  [5, colors.onStopLight],
  [8, colors.onStopLight],
  [9, colors.onStopDark],
  [13, colors.onStopLight],
])('số của điểm %s là màu đọc được trên màu điểm', async (number, ink) => {
  await render(<StopDot number={number} />)
  expect(screen.getByText(String(number))).toHaveStyle({ color: ink })
})
