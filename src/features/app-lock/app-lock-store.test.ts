import { resetNativeMocks } from '@/test/native-mocks'
import { clearStored, failStored } from '@/test/render'

import { loadAppLock, setAppLock } from './app-lock-store'

beforeEach(() => {
  clearStored()
  resetNativeMocks()
  jest.spyOn(console, 'warn').mockImplementation(() => undefined)
})

afterEach(() => jest.restoreAllMocks())

test('chưa bật bao giờ: tắt', async () => {
  expect(await loadAppLock('US-0001')).toBe(false)
})

test('bật cho một người: mở app lại vẫn nhớ, người khác trên cùng máy không đổi', async () => {
  expect(await setAppLock('US-0001', true)).toBe(true)
  resetNativeMocks() // như mở app lại: bỏ bản trong bộ nhớ, kho khoá của máy còn nguyên
  expect(await loadAppLock('US-0001')).toBe(true)
  expect(await loadAppLock('US-0002')).toBe(false)
})

test('tắt: mở app lại vẫn tắt', async () => {
  await setAppLock('US-0001', true)
  expect(await setAppLock('US-0001', false)).toBe(true)
  resetNativeMocks()
  expect(await loadAppLock('US-0001')).toBe(false)
})

test('kho khoá không ghi được: giữ như cũ và báo lại', async () => {
  failStored('write')
  expect(await setAppLock('US-0001', true)).toBe(false)
  expect(await loadAppLock('US-0001')).toBe(false)
})

test('kho khoá không đọc được: coi như tắt, không khoá người dùng ở ngoài', async () => {
  await setAppLock('US-0001', true)
  resetNativeMocks()
  failStored('read')
  expect(await loadAppLock('US-0001')).toBe(false)
})
