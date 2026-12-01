import { fireEvent, screen } from '@testing-library/react-native'
import { useState, type ReactElement } from 'react'
import { Pressable } from 'react-native'

import { renderApp } from '@/test/render'

import { FillByDayCard } from './FillByDayCard'
import { StatusCountsCard } from './StatusCountsCard'
import { WeightByVehicleCard } from './WeightByVehicleCard'

/* Ba biểu đồ của tab Tổng quan: số đọc được bằng chữ, hình chỉ để nhìn. */

const DAYS = [
  { date: '2026-09-10', averagePercent: null, planCount: 0 },
  { date: '2026-09-11', averagePercent: 61.25, planCount: 1 },
  { date: '2026-09-12', averagePercent: null, planCount: 0 },
  { date: '2026-09-13', averagePercent: 78.4, planCount: 2 },
  { date: '2026-09-14', averagePercent: null, planCount: 0 },
]

const PLOT = { includeHiddenElements: true }

/** Đổi dữ liệu của cùng một thẻ, như khi số của kỳ mới về. */
function Swap({ first, second }: { first: ReactElement; second: ReactElement }) {
  const [swapped, setSwapped] = useState(false)
  return (
    <>
      <Pressable accessibilityRole="button" accessibilityLabel="Đổi kỳ" onPress={() => setSwapped(true)} />
      {swapped ? second : first}
    </>
  )
}

describe('Lấp đầy theo ngày', () => {
  test('mở ra ở ngày cuối có số; bước lùi, tiến bỏ qua ngày trống', async () => {
    await renderApp(<FillByDayCard days={DAYS} mock={false} />)
    expect(screen.getByRole('header', { name: 'Lấp đầy theo ngày' })).toBeOnTheScreen()
    expect(screen.getByText('13/09/2026')).toBeOnTheScreen()
    expect(screen.getByText('78,4% · 2 chuyến')).toBeOnTheScreen()
    expect(screen.getByRole('button', { name: 'Ngày sau có số' })).toBeDisabled()

    await fireEvent.press(screen.getByRole('button', { name: 'Ngày trước có số' }))
    expect(screen.getByText('11/09/2026')).toBeOnTheScreen()
    expect(screen.getByText('61,3% · 1 chuyến')).toBeOnTheScreen()
    expect(screen.getByRole('button', { name: 'Ngày trước có số' })).toBeDisabled()
  })

  test('chạm vào biểu đồ thì chọn ngày có số gần chỗ chạm', async () => {
    await renderApp(<FillByDayCard days={DAYS} mock={false} />)
    await fireEvent(screen.getByTestId('fill-plot-frame', PLOT), 'layout', { nativeEvent: { layout: { width: 300, height: 160, x: 0, y: 0 } } })
    await fireEvent.press(screen.getByTestId('fill-plot', PLOT), { nativeEvent: { locationX: 70 } })
    expect(screen.getByText('11/09/2026')).toBeOnTheScreen()
  })

  test('kỳ mới về: ngày đang chọn theo kỳ mới', async () => {
    await renderApp(<Swap first={<FillByDayCard days={DAYS} mock={false} />} second={<FillByDayCard days={DAYS.slice(2)} mock={false} />} />)
    await fireEvent.press(screen.getByRole('button', { name: 'Ngày trước có số' }))
    expect(screen.getByText('11/09/2026')).toBeOnTheScreen()
    await fireEvent.press(screen.getByRole('button', { name: 'Đổi kỳ' }))
    expect(screen.getByText('13/09/2026')).toBeOnTheScreen()
  })

  test('bảng số: mỗi ngày có số một dòng', async () => {
    await renderApp(<FillByDayCard days={DAYS} mock={false} />)
    await fireEvent.press(screen.getByRole('button', { name: 'Xem bảng số' }))
    expect(screen.getByRole('header', { name: 'Bảng số của biểu đồ Lấp đầy theo ngày' })).toBeOnTheScreen()
    expect(screen.getByLabelText('11/09/2026: 61,3%, 1 chuyến')).toBeOnTheScreen()
    expect(screen.getByLabelText('13/09/2026: 78,4%, 2 chuyến')).toBeOnTheScreen()
    expect(screen.queryByLabelText(/^12\/09\/2026/)).toBeNull()
  })

  test.each([
    [true, 1],
    [false, 0],
  ])('số của mock: %s thì có %d nhãn MOCK RESULT', async (mock, tags) => {
    await renderApp(<FillByDayCard days={DAYS} mock={mock} />)
    expect(screen.queryAllByText('MOCK RESULT')).toHaveLength(tags)
  })

  test('kỳ chưa có bản duyệt nào: một câu thay biểu đồ', async () => {
    await renderApp(<FillByDayCard days={DAYS.filter((day) => day.averagePercent === null)} mock />)
    expect(screen.getByText('Chưa có chuyến nào trong kỳ được duyệt phương án.')).toBeOnTheScreen()
    expect(screen.queryByRole('button', { name: 'Ngày trước có số' })).toBeNull()
    expect(screen.queryByText('MOCK RESULT')).toBeNull()
  })
})

const vehicle = (vehicleId: string, vehicleName: string, deliveredWeightKg: number) => ({
  vehicleId,
  vehicleName,
  tripCount: 1,
  deliveredWeightKg,
  averageFillPercent: null,
})

describe('Khối lượng đã giao theo xe', () => {
  test('chỉ xe đã giao được hàng, kèm khối lượng và tỷ lệ', async () => {
    await renderApp(<WeightByVehicleCard vehicles={[vehicle('1', 'Hino 8T · 51C-123.45', 3000), vehicle('2', 'Isuzu 3,5T', 1000), vehicle('3', 'Xe nghỉ', 0)]} />)
    expect(screen.getByLabelText(/^Hino 8T · 51C-123\.45: 3\.000(,0)? kg, 75,0%$/)).toBeOnTheScreen()
    expect(screen.getByLabelText(/^Isuzu 3,5T: 1\.000(,0)? kg, 25,0%$/)).toBeOnTheScreen()
    expect(screen.queryByText('Xe nghỉ')).toBeNull()
  })

  test('chưa xe nào giao được hàng: một câu thay biểu đồ', async () => {
    await renderApp(<WeightByVehicleCard vehicles={[vehicle('3', 'Xe nghỉ', 0)]} />)
    expect(screen.getByRole('header', { name: 'Khối lượng đã giao theo xe' })).toBeOnTheScreen()
    expect(screen.getByText('Chưa có kiện nào được giao trong kỳ.')).toBeOnTheScreen()
  })
})

test('Chuyến theo trạng thái: thanh tỷ lệ dài đúng phần của trạng thái, ẩn với trình đọc màn hình', async () => {
  await renderApp(<StatusCountsCard entries={[{ status: 'DELIVERED', count: 3 }, { status: 'CANCELLED', count: 1 }]} total={4} />)
  expect(screen.getByTestId('status-bar-DELIVERED', PLOT)).toHaveStyle({ width: '75%' })
  expect(screen.getByTestId('status-bar-CANCELLED', PLOT)).toHaveStyle({ width: '25%' })
  expect(screen.getByLabelText(/^Đã giao: 3, 75,0%$/)).toBeOnTheScreen()
})
