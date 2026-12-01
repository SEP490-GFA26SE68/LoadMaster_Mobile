import { ImageManipulator, SaveFormat } from 'expo-image-manipulator'
import { launchCameraAsync, launchImageLibraryAsync, requestCameraPermissionsAsync } from 'expo-image-picker'

/** Cạnh dài nhất của ảnh gửi đi: đủ đọc chữ trên nhãn, đủ nhẹ cho mạng di động. */
const MAX_EDGE_PX = 1280
const JPEG_QUALITY = 0.6

/*
 * Ảnh người dùng đưa vào app (đính kèm yêu cầu hỗ trợ, ảnh giao hàng): luôn là data URL JPEG đã thu nhỏ và nén, nên một ảnh vài trăm KB.
 */

/**
 * Mở thư viện ảnh của máy, trả các ảnh đã chọn. Người dùng huỷ thì rỗng; ảnh không đọc được là lỗi. `limit` là số ảnh còn đính kèm được: máy cũ không tự chặn số ảnh nên phần dư bị bỏ ở đây.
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

export type TakenPhoto = { readonly kind: 'photo'; readonly dataUrl: string } | { readonly kind: 'cancelled' } | { readonly kind: 'denied' }

/** Mở camera của máy chụp một ảnh. Chưa cho phép dùng camera là `denied` để màn nói rõ; ảnh không đọc được là lỗi. */
export async function takePhoto(): Promise<TakenPhoto> {
  const permission = await requestCameraPermissionsAsync()
  if (!permission.granted) return { kind: 'denied' }
  const result = await launchCameraAsync({ mediaTypes: ['images'], quality: 1 })
  const asset = result.canceled ? undefined : result.assets[0]
  return asset === undefined ? { kind: 'cancelled' } : { kind: 'photo', dataUrl: await dataUrlOf(asset) }
}

async function dataUrlOf({ uri, width, height }: { readonly uri: string; readonly width: number; readonly height: number }): Promise<string> {
  const context = ImageManipulator.manipulate(uri)
  if (Math.max(width, height) > MAX_EDGE_PX) context.resize(width >= height ? { width: MAX_EDGE_PX } : { height: MAX_EDGE_PX })
  const rendered = await context.renderAsync()
  const { base64 } = await rendered.saveAsync({ base64: true, compress: JPEG_QUALITY, format: SaveFormat.JPEG })
  if (!base64) throw new Error('Không đọc được ảnh đã chọn')
  return `data:image/jpeg;base64,${base64}`
}
