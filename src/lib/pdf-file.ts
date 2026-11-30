import { ApiError } from '@/data/http'
import { hasNativeModule } from '@/lib/native-module'

/*
 * Tệp PDF máy chủ dựng (nhãn kiện): ghi vào bộ nhớ đệm của app rồi đưa cho hộp in hoặc hộp chia sẻ của máy. Ba gói Expo ném lúc tải khi bản
 * cài thiếu phần native (dev client cũ) nên chỉ `require` khi đã có module — nơi gọi hỏi `supportsPdf` trước và ẩn nút.
 */

type FileSystem = typeof import('expo-file-system')
type Print = typeof import('expo-print')
type Sharing = typeof import('expo-sharing')

/** iOS báo lỗi này khi người dùng đóng hộp in mà không in. */
const PRINT_CLOSED = 'ERR_PRINT_INCOMPLETE'

/** Bản cài ghi và in được tệp PDF. */
export function supportsPdf(): boolean {
  return hasNativeModule('FileSystem') && hasNativeModule('ExpoPrint')
}

/** Máy mở được hộp chia sẻ không (gửi qua ứng dụng khác, lưu vào máy). */
export async function canSharePdf(): Promise<boolean> {
  if (!hasNativeModule('ExpoSharing')) return false
  try {
    return await sharing().isAvailableAsync()
  } catch {
    return false
  }
}

/** Ghi tệp vào bộ nhớ đệm (đè tệp cùng tên), trả đường dẫn của nó. */
export function savePdf(name: string, bytes: Uint8Array): string {
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- gói ném lúc tải khi bản cài thiếu phần native
  const { File, Paths } = require('expo-file-system') as FileSystem
  try {
    const file = new File(Paths.cache, name)
    file.create({ overwrite: true })
    file.write(bytes)
    return file.uri
  } catch {
    throw new ApiError('PDF_SAVE_FAILED')
  }
}

/** Mở hộp in của máy. Người dùng đóng hộp in không phải lỗi. */
export async function printPdf(uri: string): Promise<void> {
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- gói ném lúc tải khi bản cài thiếu phần native
  const print = require('expo-print') as Print
  try {
    await print.printAsync({ uri })
  } catch (error) {
    if ((error as { code?: unknown } | null)?.code !== PRINT_CLOSED) throw new ApiError('PRINT_FAILED')
  }
}

/** Mở hộp chia sẻ của máy. */
export async function sharePdf(uri: string, title: string): Promise<void> {
  try {
    await sharing().shareAsync(uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: title })
  } catch {
    throw new ApiError('SHARE_FAILED')
  }
}

function sharing(): Sharing {
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- gói ném lúc tải khi bản cài thiếu phần native
  return require('expo-sharing') as Sharing
}
