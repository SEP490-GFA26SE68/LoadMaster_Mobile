import { fireEvent, screen } from '@testing-library/react-native'
import { StyleSheet } from 'react-native'

import { renderApp } from '@/test/render'
import { TOUCH } from '@/theme/tokens'

import type { DriverTripDetail, DriverTripDetailStop } from '../driver-model'
import { DepotCard } from './DepotCard'
import { DispatcherCard } from './DispatcherCard'
import { StopDetailCard } from './StopDetailCard'

const STOP: DriverTripDetailStop = {
  id: '11',
  number: 1,
  name: 'Siêu thị Biên Hoà',
  address: '12 Phạm Văn Thuận, Biên Hoà',
  lat: 10.95,
  lng: 106.82,
  status: 'PENDING',
  contactName: 'Chị Hoa',
  contactPhone: '0909 111 222',
  packages: [],
}

const DETAIL: DriverTripDetail = {
  id: '7',
  code: 'TRIP-7',
  status: 'LOADING',
  depot: { name: 'Kho Long Bình', address: 'Long Bình, Biên Hoà', lat: 10.9, lng: 106.9 },
  totalStops: 1,
  totalPackages: 0,
  stops: [STOP],
}

/** Chiều cao tối thiểu thật của nút sau khi gộp kiểu riêng của màn. */
function minHeightOf(name: string): number {
  const { minHeight } = StyleSheet.flatten(screen.getByRole('button', { name }).props.style)
  return Number(minHeight)
}

describe('thẻ điểm dừng của màn chi tiết chuyến tài xế', () => {
  test.each([
    ['AT_RISK', 'Sát hạn'],
    ['MISSED', 'Trễ hạn dự kiến'],
  ] as const)('mức hạn %s đọc bằng chữ "%s", không hiện mã của máy chủ', async (plannedStatus, label) => {
    await renderApp(<StopDetailCard stop={{ ...STOP, plannedStatus }} />)
    await fireEvent.press(screen.getByRole('button', { name: /12 Phạm Văn Thuận/ }))

    expect(screen.getByText(label)).toBeOnTheScreen()
    expect(screen.queryByText(plannedStatus)).toBeNull()
  })

  test('điểm kịp hạn không có chip mức hạn', async () => {
    await renderApp(<StopDetailCard stop={{ ...STOP, plannedStatus: 'OK' }} />)
    await fireEvent.press(screen.getByRole('button', { name: /12 Phạm Văn Thuận/ }))

    expect(screen.queryByText('Kịp hạn')).toBeNull()
  })

  test('nút Chỉ đường và Gọi điện của điểm cao đủ vùng chạm', async () => {
    await renderApp(<StopDetailCard stop={STOP} />)
    await fireEvent.press(screen.getByRole('button', { name: /12 Phạm Văn Thuận/ }))

    expect(minHeightOf('Chỉ đường')).toBeGreaterThanOrEqual(TOUCH)
    expect(minHeightOf('Gọi điện')).toBeGreaterThanOrEqual(TOUCH)
  })

  test('nút Gọi điều phối và Chỉ đường tới kho cao đủ vùng chạm', async () => {
    await renderApp(
      <>
        <DispatcherCard dispatcher={{ name: 'Nguyễn Minh Phúc', phone: '0909 333 444' }} />
        <DepotCard detail={DETAIL} />
      </>,
    )
    await fireEvent.press(screen.getByRole('button', { name: /Điều phối viên phụ trách/ }))

    expect(minHeightOf('Gọi điều phối')).toBeGreaterThanOrEqual(TOUCH)
    expect(minHeightOf('Chỉ đường tới kho')).toBeGreaterThanOrEqual(TOUCH)
  })
})
