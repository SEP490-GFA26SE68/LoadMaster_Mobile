/**
 * Bộ font của app: chọn file theo vai trò và độ đậm, và luật "chưa nạp thì font hệ thống". Trạng thái nạp nằm ở cấp module nên mỗi test
 * nạp một bản module riêng (`jest.isolateModules`), với `expo-font` giả do test quyết nạp xong, lỗi hay treo.
 */
type FontsModule = typeof import('./fonts')

const mockLoadAsync = jest.fn<Promise<void>, [Record<string, number>]>()
jest.mock('expo-font', () => ({ loadAsync: (map: Record<string, number>) => mockLoadAsync(map) }))

function freshModule(): FontsModule {
  let fonts: FontsModule | undefined
  jest.isolateModules(() => {
    fonts = jest.requireActual<FontsModule>('./fonts')
  })
  if (fonts === undefined) throw new Error('không nạp được module font')
  return fonts
}

afterEach(() => {
  jest.useRealTimers()
  jest.restoreAllMocks()
})

test('chưa nạp xong thì không trả họ font nào: chữ dùng font hệ thống', async () => {
  // Đồng hồ giả: hẹn giờ chờ font của lần nạp treo này không sống quá test
  jest.useFakeTimers()
  mockLoadAsync.mockReturnValue(new Promise(() => {}))
  const fonts = freshModule()
  expect(fonts.fontFamilyFor('display', '700')).toBeUndefined()
  void fonts.loadAppFonts()
  expect(fonts.fontState()).toBe('loading')
  expect(fonts.fontFamilyFor('text', '400')).toBeUndefined()
})

test('nạp xong thì chọn file theo vai trò và độ đậm gần nhất', async () => {
  mockLoadAsync.mockResolvedValue(undefined)
  const fonts = freshModule()
  await fonts.loadAppFonts()
  expect(fonts.fontState()).toBe('loaded')

  // Archivo: 600 ở độ rộng 106 %, 700 ở 112 %
  expect(fonts.fontFamilyFor('display', '700')).toBe('ArchivoW112-Bold')
  expect(fonts.fontFamilyFor('display', 'bold')).toBe('ArchivoW112-Bold')
  expect(fonts.fontFamilyFor('display', '600')).toBe('ArchivoW106-SemiBold')
  expect(fonts.fontFamilyFor('display', 400)).toBe('ArchivoW106-SemiBold')
  // Cách đều hai file thì lấy file đậm hơn
  expect(fonts.fontFamilyFor('display', '650' as '600')).toBe('ArchivoW112-Bold')

  expect(fonts.fontFamilyFor('text', undefined)).toBe('BeVietnamPro-Regular')
  expect(fonts.fontFamilyFor('text', 'normal')).toBe('BeVietnamPro-Regular')
  expect(fonts.fontFamilyFor('text', '500')).toBe('BeVietnamPro-Medium')
  expect(fonts.fontFamilyFor('text', '600')).toBe('BeVietnamPro-SemiBold')
  expect(fonts.fontFamilyFor('text', '800')).toBe('BeVietnamPro-SemiBold')

  expect(fonts.fontFamilyFor('mono', '400')).toBe('JetBrainsMono-Medium')
  expect(fonts.fontFamilyFor('mono', '500')).toBe('JetBrainsMono-Medium')
  expect(fonts.fontFamilyFor('mono', '700')).toBe('JetBrainsMono-SemiBold')
})

test('nạp đủ bảy file một lần, gọi lại không nạp lại', async () => {
  mockLoadAsync.mockResolvedValue(undefined)
  const fonts = freshModule()
  await Promise.all([fonts.loadAppFonts(), fonts.loadAppFonts()])
  expect(mockLoadAsync).toHaveBeenCalledTimes(1)
  expect(Object.keys(mockLoadAsync.mock.calls[0]?.[0] ?? {}).sort()).toEqual([
    'ArchivoW106-SemiBold',
    'ArchivoW112-Bold',
    'BeVietnamPro-Medium',
    'BeVietnamPro-Regular',
    'BeVietnamPro-SemiBold',
    'JetBrainsMono-Medium',
    'JetBrainsMono-SemiBold',
  ])
})

test('nạp lỗi thì app vẫn chạy với font hệ thống', async () => {
  const warn = jest.spyOn(console, 'warn').mockImplementation(() => {})
  mockLoadAsync.mockRejectedValue(new Error('hỏng file font'))
  const fonts = freshModule()
  await expect(fonts.loadAppFonts()).resolves.toBeUndefined()
  expect(fonts.fontState()).toBe('failed')
  expect(fonts.fontFamilyFor('display', '700')).toBeUndefined()
  expect(warn).toHaveBeenCalled()
})

test('nạp quá lâu thì thôi giữ màn đầu; font về muộn vẫn được dùng', async () => {
  jest.useFakeTimers()
  let finish: () => void = () => {}
  mockLoadAsync.mockReturnValue(new Promise<void>((resolve) => (finish = resolve)))
  const fonts = freshModule()
  const loading = fonts.loadAppFonts()
  jest.advanceTimersByTime(fonts.FONT_WAIT_MS - 1)
  expect(fonts.fontState()).toBe('loading')
  jest.advanceTimersByTime(1)
  expect(fonts.fontState()).toBe('waited')
  expect(fonts.fontFamilyFor('text', '400')).toBeUndefined()

  finish()
  await loading
  expect(fonts.fontState()).toBe('loaded')
  expect(fonts.fontFamilyFor('text', '400')).toBe('BeVietnamPro-Regular')
})
