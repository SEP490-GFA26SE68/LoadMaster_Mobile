import { act, render, screen } from '@testing-library/react-native'
import { Appearance, Text, View } from 'react-native'

import { resetNativeMocks } from '@/test/native-mocks'
import { clearStored, failStored } from '@/test/render'

import { setThemePreference, themePreference } from './preference'
import { createStyles, darkTheme, lightTheme, ThemeProvider, useTheme, type Theme } from './theme'
import { badgeTones, colors, type BadgeTone } from './tokens'

const systemScheme = jest.requireMock<{ default: jest.Mock }>('react-native/Libraries/Utilities/useColorScheme').default

jest.mock('react-native/Libraries/Utilities/useColorScheme', () => ({ __esModule: true, default: jest.fn(() => 'light') }))

beforeEach(() => {
  clearStored()
  resetNativeMocks()
  systemScheme.mockReturnValue('light')
  jest.spyOn(Appearance, 'setColorScheme').mockImplementation(() => {})
})

afterEach(() => jest.restoreAllMocks())

/** Tương phản WCAG 2.1 của hai mã màu `#rrggbb`. */
function contrast(a: string, b: string): number {
  const luminance = (hex: string) => {
    const channel = (from: number) => {
      const value = parseInt(hex.slice(from, from + 2), 16) / 255
      return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
    }
    return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5)
  }
  const [x, y] = [luminance(a), luminance(b)]
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)
}

const THEMES: readonly (readonly [string, Theme])[] = [
  ['sáng', lightTheme],
  ['tối', darkTheme],
]

describe.each(THEMES)('bảng màu %s', (_name, theme) => {
  const { colors: c, badgeTones: b } = theme
  const surfaces = [c.bg, c.surface, c.app]

  test('chữ đọc được trên mọi nền của màn: ít nhất 4,5:1', () => {
    for (const ink of [c.text, c.text2, c.text3, c.primary, c.success, c.warning, c.danger]) {
      for (const surface of surfaces) expect([ink, surface, contrast(ink, surface) >= 4.5]).toEqual([ink, surface, true])
    }
    expect(contrast(c.text, c.primaryBg)).toBeGreaterThanOrEqual(4.5)
    expect(contrast(c.primary, c.primaryBg)).toBeGreaterThanOrEqual(4.5)
    expect(contrast(c.text2, c.primaryBg)).toBeGreaterThanOrEqual(4.5)
  })

  test('chữ trên nút chính và nút nguy hiểm, kể cả lúc nhấn: ít nhất 4,5:1', () => {
    for (const fill of [c.primaryFill, c.primaryFillPressed]) expect(contrast(c.onPrimary, fill)).toBeGreaterThanOrEqual(4.5)
    for (const fill of [c.dangerFill, c.dangerFillPressed]) expect(contrast(c.onDanger, fill)).toBeGreaterThanOrEqual(4.5)
  })

  test('chữ của chip và dải thông báo trên nền của tông: ít nhất 4,5:1', () => {
    for (const tone of Object.keys(b) as BadgeTone[]) {
      expect([tone, contrast(b[tone].fg, b[tone].bg) >= 4.5]).toEqual([tone, true])
      expect([tone, contrast(c.text, b[tone].bg) >= 4.5]).toEqual([tone, true])
    }
  })

  test('viền ô nhập, công tắc, cột biểu đồ tách khỏi nền thẻ: ít nhất 3:1', () => {
    for (const mark of [c.lineStrong, c.switchOff, c.switchOn, c.primary]) expect([mark, contrast(mark, c.bg) >= 3]).toEqual([mark, true])
    for (const track of [c.switchOff, c.switchOn]) expect(contrast(c.switchThumb, track)).toBeGreaterThanOrEqual(3)
  })

  test('dải trời và khung 3D luôn tối, chữ điểm giao luôn cùng màu', () => {
    for (const name of ['sky', 'skyText', 'skySolid', 'skySolidBorder', 'canvas', 'onStopLight', 'onStopDark', 'highlight'] as const) {
      expect(c[name]).toBe(colors[name])
    }
  })
})

test('thẻ nổi trên nền màn: hai bảng màu đều tách được thẻ khỏi nền', () => {
  expect(lightTheme.colors.bg).not.toBe(lightTheme.colors.app)
  expect(darkTheme.colors.bg).not.toBe(darkTheme.colors.app)
  expect(Object.keys(darkTheme.colors).sort()).toEqual(Object.keys(colors).sort())
  expect(Object.keys(darkTheme.badgeTones).sort()).toEqual(Object.keys(badgeTones).sort())
})

const useStyles = createStyles(({ colors: c }) => ({ box: { backgroundColor: c.bg, flexDirection: 'row' } }))

function Probe() {
  const { scheme } = useTheme()
  const styles = useStyles()
  return (
    <View testID="box" style={styles.box}>
      <Text>{scheme}</Text>
    </View>
  )
}

const open = () =>
  render(
    <ThemeProvider>
      <Probe />
    </ThemeProvider>,
  )

test('không có ThemeProvider thì là bảng màu sáng', async () => {
  await render(<Probe />)
  expect(screen.getByText('light')).toBeOnTheScreen()
  expect(screen.getByTestId('box')).toHaveStyle({ backgroundColor: colors.bg })
})

test('mặc định là Sáng dù máy đang tối', async () => {
  systemScheme.mockReturnValue('dark')
  await open()
  expect(await screen.findByText('light')).toBeOnTheScreen()
  expect(await themePreference.load()).toBe('light')
})

test('chọn Tối thì đổi ngay, và báo cho máy để hộp thoại của hệ điều hành cũng tối', async () => {
  await open()
  await act(() => setThemePreference('dark'))
  expect(screen.getByText('dark')).toBeOnTheScreen()
  expect(screen.getByTestId('box')).toHaveStyle({ backgroundColor: darkTheme.colors.bg, flexDirection: 'row' })
  expect(Appearance.setColorScheme).toHaveBeenLastCalledWith('dark')

  await act(() => setThemePreference('light'))
  expect(screen.getByTestId('box')).toHaveStyle({ backgroundColor: colors.bg })
  expect(Appearance.setColorScheme).toHaveBeenLastCalledWith('light')
})

test('lựa chọn còn sau khi mở lại app', async () => {
  await setThemePreference('dark')
  resetNativeMocks()
  await open()
  expect(await screen.findByText('dark')).toBeOnTheScreen()
})

test('Theo máy: đi theo chế độ của máy, trả quyền chọn cho hệ điều hành', async () => {
  systemScheme.mockReturnValue('dark')
  await setThemePreference('system')
  await open()
  expect(await screen.findByText('dark')).toBeOnTheScreen()
  expect(Appearance.setColorScheme).toHaveBeenLastCalledWith('unspecified')
  systemScheme.mockReturnValue('light')
  await screen.rerender(
    <ThemeProvider>
      <Probe />
    </ThemeProvider>,
  )
  expect(screen.getByText('light')).toBeOnTheScreen()
})

test('kho của máy từ chối thì vẫn là Sáng', async () => {
  failStored(['read'])
  await open()
  expect(await screen.findByText('light')).toBeOnTheScreen()
})

test('mỗi bảng màu chỉ dựng style một lần', async () => {
  const build = jest.fn(({ colors: c }: Theme) => ({ box: { backgroundColor: c.bg } }))
  const useCounted = createStyles(build)
  function Counted() {
    useCounted()
    return null
  }
  await render(
    <ThemeProvider>
      <Counted />
      <Counted />
    </ThemeProvider>,
  )
  expect(build).toHaveBeenCalledTimes(1)
  await act(() => setThemePreference('dark'))
  expect(build).toHaveBeenCalledTimes(2)
})
