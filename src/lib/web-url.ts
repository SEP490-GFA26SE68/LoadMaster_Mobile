/**
 * Địa chỉ bản web của LoadMaster, nơi có trang pháp lý và Hỏi đáp. Không viết tên miền trong code: để trống thì app không có liên kết nào
 * tới web. Giá trị không phải http(s) là lỗi lúc mở app.
 */
export function resolveWebUrl(raw: string | undefined): string | null {
  const value = raw?.trim().replace(/\/+$/, '') ?? ''
  if (value === '') return null
  if (!/^https?:\/\/\S+$/i.test(value)) throw new Error(`EXPO_PUBLIC_WEB_URL phải là địa chỉ http(s): ${value}`)
  return value
}

/** Expo chỉ thay thế `process.env.EXPO_PUBLIC_*` khi tên biến viết đầy đủ. */
export const webUrl = resolveWebUrl(process.env.EXPO_PUBLIC_WEB_URL)
