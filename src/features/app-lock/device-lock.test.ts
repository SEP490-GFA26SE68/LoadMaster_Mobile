import { hasNativeModule } from '@/lib/native-module'
import { deviceAuthPrompts, expoLocalAuthentication, resetNativeMocks, setDeviceAuth, setDeviceLock } from '@/test/native-mocks'

import { askDevice, hasDeviceLock, supportsDeviceLock } from './device-lock'

jest.mock('@/lib/native-module', () => ({ hasNativeModule: jest.fn(() => true) }))

const TEXT = { message: 'Mở khoá LoadMaster', cancel: 'Huỷ' }

beforeEach(() => {
  resetNativeMocks()
  jest.mocked(hasNativeModule).mockReturnValue(true)
})

test('máy xác nhận được', async () => {
  expect(await askDevice(TEXT)).toBe('ok')
  // Không tắt mã của máy: máy chỉ có mã PIN, hay tay ướt không quét được vân tay, vẫn mở được
  expect(expoLocalAuthentication.authenticateAsync).toHaveBeenCalledWith({ promptMessage: 'Mở khoá LoadMaster', cancelLabel: 'Huỷ', disableDeviceFallback: false })
})

test.each(['user_cancel', 'app_cancel', 'system_cancel', 'user_fallback'])('người dùng hay máy bỏ dở (%s): không phải lỗi', async (error) => {
  setDeviceAuth(error)
  expect(await askDevice(TEXT)).toBe('cancelled')
})

test.each(['not_enrolled', 'passcode_not_set', 'not_available'])('máy không còn khoá màn hình (%s)', async (error) => {
  setDeviceAuth(error)
  expect(await askDevice(TEXT)).toBe('unavailable')
})

test.each(['lockout', 'authentication_failed', 'timeout', 'unknown'])('không xác nhận được (%s)', async (error) => {
  setDeviceAuth(error)
  expect(await askDevice(TEXT)).toBe('failed')
})

test('máy ném lỗi: không xác nhận được', async () => {
  expoLocalAuthentication.authenticateAsync.mockRejectedValueOnce(new Error('không có Activity'))
  expect(await askDevice(TEXT)).toBe('failed')
})

test('khoá màn hình của máy: chưa đặt, chỉ có mã PIN, có vân tay', async () => {
  setDeviceLock(0)
  expect(await hasDeviceLock()).toBe(false)
  setDeviceLock(1)
  expect(await hasDeviceLock()).toBe(true)
  setDeviceLock(3)
  expect(await hasDeviceLock()).toBe(true)
})

test('bản cài chưa có phần hỏi vân tay: không hỗ trợ, không gọi máy', async () => {
  jest.mocked(hasNativeModule).mockReturnValue(false)
  expect(supportsDeviceLock()).toBe(false)
  expect(await hasDeviceLock()).toBe(false)
  expect(await askDevice(TEXT)).toBe('unavailable')
  expect(deviceAuthPrompts()).toBe(0)
})
