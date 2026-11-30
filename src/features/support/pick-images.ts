import { ImageManipulator, SaveFormat } from 'expo-image-manipulator'
import { launchImageLibraryAsync } from 'expo-image-picker'

/** Cạnh dài nhất của ảnh gửi đi: đủ đọc chữ trên nhãn, đủ nhẹ cho mạng di động. */
const MAX_EDGE_PX = 1280
const JPEG_QUALITY = 0.6

/**
 * Mở thư viện ảnh của máy, trả các ảnh đã chọn thành data URL JPEG — dạng máy chủ lưu cùng yêu cầu hỗ trợ. Người dùng huỷ thì rỗng; ảnh
 * không đọc được là lỗi. `limit` là số ảnh còn đính kèm được: máy cũ không tự chặn số ảnh nên phần dư bị bỏ ở đây.
 */
export async function pickImages(limit: number): Promise<string[]> {
  const result = await launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsMultipleSelection: limit > 1,
    selectionLimit: limit,
    quality: 1,
  })
  if (result.canceled) return []
  const images: string[] = []
  // Lần lượt từng ảnh: giải nén vài ảnh 12 MP cùng lúc là máy yếu hết bộ nhớ
  for (const asset of result.assets.slice(0, limit)) images.push(await dataUrlOf(asset))
  return images
}

async function dataUrlOf({ uri, width, height }: { readonly uri: string; readonly width: number; readonly height: number }): Promise<string> {
  const context = ImageManipulator.manipulate(uri)
  if (Math.max(width, height) > MAX_EDGE_PX) context.resize(width >= height ? { width: MAX_EDGE_PX } : { height: MAX_EDGE_PX })
  const rendered = await context.renderAsync()
  const { base64 } = await rendered.saveAsync({ base64: true, compress: JPEG_QUALITY, format: SaveFormat.JPEG })
  if (!base64) throw new Error('Không đọc được ảnh đã chọn')
  return `data:image/jpeg;base64,${base64}`
}
