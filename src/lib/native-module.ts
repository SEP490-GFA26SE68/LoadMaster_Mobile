/**
 * Bản cài trên máy có module native này không. Gói Expo gọi `requireNativeModule` lúc tải: thiếu module thì **ném**, và LogBox vẫn hiện dù
 * `try/catch` — bản dev client dựng trước khi thêm gói là như vậy. Hỏi qua `requireOptionalNativeModule` (im lặng) rồi mới `require` gói.
 * Jest không có native: trả `true` để test dùng bản mock.
 */
export function hasNativeModule(name: string): boolean {
  if (process.env.NODE_ENV === 'test') return true
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports -- gói lõi của Expo, chỉ hỏi khi cần
    const core = require('expo-modules-core') as { requireOptionalNativeModule?: (name: string) => unknown }
    return core.requireOptionalNativeModule?.(name) != null
  } catch {
    return false
  }
}
