import { act, render, screen } from '@testing-library/react-native'

import { loadAppFonts } from '@/theme/fonts'

import { AppText } from './AppText'

// `expo-font` giả: test quyết lúc bộ font nạp xong
let mockFinishLoading: () => void = () => {}
const mockLoading = new Promise<void>((resolve) => (mockFinishLoading = resolve))
jest.mock('expo-font', () => ({ loadAsync: () => mockLoading }))

describe('trước khi font nạp xong', () => {
  test('chữ dùng font hệ thống với độ đậm của thang chữ, rồi đổi sang Archivo khi font về', async () => {
    void loadAppFonts()
    await render(<AppText variant="title">Chuyến hàng</AppText>)
    const title = screen.getByText('Chuyến hàng')
    expect(title).toHaveStyle({ fontWeight: '700' })
    expect(title).not.toHaveStyle({ fontFamily: 'ArchivoW112-Bold' })

    await act(async () => {
      mockFinishLoading()
      await loadAppFonts()
    })
    expect(screen.getByText('Chuyến hàng')).toHaveStyle({ fontFamily: 'ArchivoW112-Bold', fontWeight: 'normal' })
  })
})

describe('font đã nạp', () => {
  beforeAll(async () => {
    mockFinishLoading()
    await loadAppFonts()
  })

  test('tiêu đề là Archivo, chữ thân là Be Vietnam Pro', async () => {
    await render(
      <>
        <AppText variant="title">Tổng quan</AppText>
        <AppText variant="heading">Điểm giao</AppText>
        <AppText>Đã giao đủ hàng</AppText>
        <AppText variant="meta">14:30</AppText>
      </>,
    )
    expect(screen.getByText('Tổng quan')).toHaveStyle({ fontFamily: 'ArchivoW112-Bold', fontWeight: 'normal' })
    expect(screen.getByText('Điểm giao')).toHaveStyle({ fontFamily: 'ArchivoW106-SemiBold', fontWeight: 'normal' })
    expect(screen.getByText('Đã giao đủ hàng')).toHaveStyle({ fontFamily: 'BeVietnamPro-Regular', fontWeight: 'normal' })
    expect(screen.getByText('14:30')).toHaveStyle({ fontFamily: 'BeVietnamPro-Medium' })
  })

  test('font="mono" là JetBrains Mono', async () => {
    await render(<AppText font="mono">TRIP-2026-0914</AppText>)
    expect(screen.getByText('TRIP-2026-0914')).toHaveStyle({ fontFamily: 'JetBrainsMono-Medium', fontWeight: 'normal' })
  })

  test('độ đậm trong style của nơi gọi chọn file font, không làm đậm giả', async () => {
    await render(<AppText style={{ fontWeight: '600' }}>51A-123.45</AppText>)
    expect(screen.getByText('51A-123.45')).toHaveStyle({ fontFamily: 'BeVietnamPro-SemiBold', fontWeight: 'normal' })
  })

  test('style có họ font riêng thì giữ nguyên', async () => {
    await render(<AppText style={{ fontFamily: 'Courier', fontWeight: '600' }}>PK-0088</AppText>)
    expect(screen.getByText('PK-0088')).toHaveStyle({ fontFamily: 'Courier', fontWeight: '600' })
  })
})
