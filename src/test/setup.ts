/**
 * Chạy trước mỗi file test. Các module native được thay bằng bản chạy trong Node:
 * - `expo-secure-store` (kho khoá của máy): một bảng trong bộ nhớ, xoá giữa các test bằng `clearStored()` của `@/test/render`; `failStored()`
 *   cho kho từ chối đọc hoặc ghi;
 * - `expo-crypto`: `crypto` có sẵn của Node;
 * - `expo-camera`, `expo-location`, `expo-router`: bản giả ở `@/test/native-mocks` — test đặt quyền camera, quyền và tín hiệu vị trí, và
 *   kiểm màn đã điều hướng đi đâu;
 * - `expo-task-manager`: việc nền của GPS, test phát vị trí nền bằng `emitBackgroundPosition`;
 * - `expo-local-authentication`: khoá màn hình của máy, test đặt máy xác nhận được hay không;
 * - `expo-notifications`: thông báo đẩy, test đặt quyền và token (`setPushDevice`) và bấm một thông báo (`tapPush`);
 * - `expo-speech`: TTS chỉ đường, bản giả `speak` / `stop`;
 * - `expo-file-system`, `expo-print`, `expo-sharing`: ghi, in, chia sẻ tệp PDF nhãn kiện — tệp đã ghi đọc lại bằng `savedFiles()`;
 * - `react-native-webview`: một `View` (Jest không có WebGL);
 * - bản nhúng khung 3D kho (`position-embed.generated`, vài MB chép từ web): hai chuỗi ngắn — test chỉ cần biết trang chèn đúng chuỗi.
 */
jest.mock('@/features/warehouse/viewer3d/position-embed.generated', () => ({ EMBED_JS: '/* embed */', EMBED_CSS: '' }))

jest.mock('expo-secure-store', () => {
  const mockStored = new Map<string, string>()
  const mockFailing = new Set<'read' | 'write'>()
  const store = globalThis as { clearStoredForTest?: () => void; failStoredForTest?: (ops: readonly ('read' | 'write')[]) => void }
  store.clearStoredForTest = () => {
    mockStored.clear()
    mockFailing.clear()
  }
  store.failStoredForTest = (ops) => ops.forEach((op) => mockFailing.add(op))
  const guard = (op: 'read' | 'write') => {
    if (mockFailing.has(op)) throw new Error('kho khoá giả từ chối')
  }
  return {
    getItemAsync: async (key: string) => {
      guard('read')
      return mockStored.get(key) ?? null
    },
    setItemAsync: async (key: string, value: string) => {
      guard('write')
      mockStored.set(key, value)
    },
    deleteItemAsync: async (key: string) => {
      guard('write')
      mockStored.delete(key)
    },
  }
})

jest.mock('expo-crypto', () => ({
  getRandomValues: <T extends ArrayBufferView>(array: T): T => globalThis.crypto.getRandomValues(array as never),
}))

/** Node không có manifest của bản cài: phiên bản app lấy từ `app.json`. */
jest.mock('expo-constants', () => ({
  ...jest.requireActual<typeof import('expo-constants')>('expo-constants'),
  __esModule: true,
  default: { expoConfig: jest.requireActual<{ expo: object }>('../../app.json').expo },
}))
jest.mock('expo-camera', () => jest.requireActual<typeof import('./native-mocks')>('./native-mocks').expoCamera)
jest.mock('expo-location', () => jest.requireActual<typeof import('./native-mocks')>('./native-mocks').expoLocation)
jest.mock('expo-task-manager', () => jest.requireActual<typeof import('./native-mocks')>('./native-mocks').expoTaskManager)
jest.mock('expo-local-authentication', () => jest.requireActual<typeof import('./native-mocks')>('./native-mocks').expoLocalAuthentication)
jest.mock('expo-notifications', () => jest.requireActual<typeof import('./native-mocks')>('./native-mocks').expoNotifications)
jest.mock('expo-speech', () => jest.requireActual<typeof import('./native-mocks')>('./native-mocks').expoSpeech)
jest.mock('expo-file-system', () => jest.requireActual<typeof import('./native-mocks')>('./native-mocks').expoFileSystem)
jest.mock('expo-print', () => jest.requireActual<typeof import('./native-mocks')>('./native-mocks').expoPrint)
jest.mock('expo-sharing', () => jest.requireActual<typeof import('./native-mocks')>('./native-mocks').expoSharing)
jest.mock('expo-router', () => jest.requireActual<typeof import('./native-mocks')>('./native-mocks').expoRouter)
// Trạng thái mạng: bản giả của chính gói (luôn có mạng); test mất mạng đặt thẳng `onlineManager.setOnline(false)`
jest.mock('@react-native-community/netinfo', () => jest.requireActual('@react-native-community/netinfo/jest/netinfo-mock.js'))
jest.mock('react-native-webview', () => {
  const { createElement } = jest.requireActual<typeof import('react')>('react')
  const { View } = jest.requireActual<typeof import('react-native')>('react-native')
  const WebView = (props: object) => createElement(View, props)
  return { WebView }
})

/*
 * Nhịp "đang trả lời" của trợ lý Lumo (2–6 giây mỗi câu, `assistant-pace.ts` chép từ web) về 0 cho mọi test: màn trò chuyện không chậm
 * đi mỗi câu hỏi. Test của chính nhịp (`assistant-session.test.ts`) đặt lại nhịp thật.
 */
jest.requireActual<typeof import('@/features/marketing/assistant/assistant-pace')>('@/features/marketing/assistant/assistant-pace').setThinkingPace(
  () => 0,
)
