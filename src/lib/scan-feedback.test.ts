import { Vibration } from 'react-native'

import { resetNativeMocks } from '@/test/native-mocks'
import { clearStored, failStored } from '@/test/render'

import { loadScanVibration, scanBuzz, setScanVibration } from './scan-feedback'
import { writeStored } from './storage'

const vibrate = jest.mocked(Vibration.vibrate)

beforeEach(() => {
  clearStored()
  resetNativeMocks()
  vibrate.mockClear()
})

afterEach(() => jest.restoreAllMocks())

test('quét đúng rung một nhịp, quét sai rung hai nhịp — hai kiểu khác nhau để nhận ra mà không nhìn màn', async () => {
  await scanBuzz(true)
  expect(vibrate.mock.calls).toStrictEqual([[60]])
  vibrate.mockClear()
  await scanBuzz(false)
  expect(vibrate).toHaveBeenCalledTimes(1)
  expect(Array.isArray(vibrate.mock.calls[0]?.[0])).toBe(true)
})

test('mặc định bật; tắt rồi thì không rung, mở lại app vẫn tắt', async () => {
  expect(await loadScanVibration()).toBe('on')
  await setScanVibration('off')
  resetNativeMocks()
  expect(await loadScanVibration()).toBe('off')
  await scanBuzz(true)
  await scanBuzz(false)
  expect(vibrate).not.toHaveBeenCalled()

  await setScanVibration('on')
  await scanBuzz(true)
  expect(vibrate).toHaveBeenCalledTimes(1)
})

test('kho khoá từ chối: đọc không được thì coi như bật, ghi không được thì lựa chọn giữ tới khi đóng app', async () => {
  jest.spyOn(console, 'warn').mockImplementation(() => undefined)
  failStored('read', 'write')
  expect(await loadScanVibration()).toBe('on')
  await setScanVibration('off')
  await scanBuzz(true)
  expect(vibrate).not.toHaveBeenCalled()
})

test('giá trị lạ đã lưu thì coi như bật', async () => {
  await writeStored('scanVibration', 'loud')
  expect(await loadScanVibration()).toBe('on')
})
