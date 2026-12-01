import { act, render, screen } from '@testing-library/react-native'
import { Text } from 'react-native'

import { resetMockDb } from '@/data/mock-db'
import { resetNativeMocks } from '@/test/native-mocks'
import { clearStored, signInAs } from '@/test/render'
import { setThemePreference, themePreference } from '@/theme/preference'
import { useTheme } from '@/theme/theme'

import { Providers } from './Providers'
import { useAppReady } from './useAppReady'

// Thư viện đo vùng an toàn bằng lệnh của máy; bản giả của chính nó vẽ ngay
jest.mock('react-native-safe-area-context', () => jest.requireActual('react-native-safe-area-context/jest/mock').default)

beforeEach(() => {
  resetMockDb()
  clearStored()
  resetNativeMocks()
})

afterEach(() => jest.restoreAllMocks())

function Probe() {
  const { scheme } = useTheme()
  const ready = useAppReady()
  return <Text>{`${scheme} ${ready ? 'xong' : 'chờ'}`}</Text>
}

const open = () =>
  render(
    <Providers>
      <Probe />
    </Providers>,
  )

test('mọi màn nằm trong bảng màu người dùng đã chọn', async () => {
  await setThemePreference('dark')
  await open()
  expect(await screen.findByText('dark xong')).toBeOnTheScreen()
})

test('chưa đọc xong lựa chọn giao diện thì app chưa sẵn sàng, để màn đầu không nháy từ sáng sang tối', async () => {
  let finish: (value: 'dark') => void = () => {}
  jest.spyOn(themePreference, 'load').mockReturnValue(new Promise((resolve) => (finish = resolve)))
  await signInAs('taixe@loadmaster.vn')
  await open()
  await act(async () => new Promise((resolve) => setTimeout(resolve, 50)))
  expect(screen.getByText('light chờ')).toBeOnTheScreen()

  await act(async () => {
    finish('dark')
    await setThemePreference('dark')
  })
  expect(await screen.findByText('dark xong')).toBeOnTheScreen()
})
