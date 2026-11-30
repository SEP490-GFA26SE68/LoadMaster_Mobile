import { resolveWebUrl } from './web-url'

test('để trống là không có; bỏ dấu / cuối', () => {
  expect(resolveWebUrl(undefined)).toBeNull()
  expect(resolveWebUrl('  ')).toBeNull()
  expect(resolveWebUrl('https://loadmaster.test/')).toBe('https://loadmaster.test')
})

test('không phải http(s) là lỗi lúc mở app', () => {
  expect(() => resolveWebUrl('loadmaster.test')).toThrow('EXPO_PUBLIC_WEB_URL')
  expect(() => resolveWebUrl('javascript:alert(1)')).toThrow('EXPO_PUBLIC_WEB_URL')
})
