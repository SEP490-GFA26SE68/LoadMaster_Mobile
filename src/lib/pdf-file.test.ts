import { hasNativeModule } from '@/lib/native-module'
import { expoPrint, expoSharing, failNextSave, resetNativeMocks, savedFiles, setSharing } from '@/test/native-mocks'

import { canSharePdf, htmlToPdf, printPdf, savePdf, sharePdf, supportsPdf } from './pdf-file'

jest.mock('@/lib/native-module', () => ({ hasNativeModule: jest.fn(() => true) }))

const BYTES = new Uint8Array([0x25, 0x50, 0x44, 0x46])

beforeEach(() => {
  resetNativeMocks()
  jest.mocked(hasNativeModule).mockReturnValue(true)
})

const withoutModule = (missing: string) => jest.mocked(hasNativeModule).mockImplementation((name) => name !== missing)

test('ghi tệp PDF vào bộ nhớ đệm của app, ghi lại thì đè tệp cũ', () => {
  const uri = savePdf('nhan-kien.pdf', BYTES)
  expect(uri).toBe('file:///cache/nhan-kien.pdf')
  expect(savedFiles()).toEqual({ 'file:///cache/nhan-kien.pdf': [0x25, 0x50, 0x44, 0x46] })

  savePdf('nhan-kien.pdf', new Uint8Array([1]))
  expect(savedFiles()).toEqual({ 'file:///cache/nhan-kien.pdf': [1] })
})

test('máy hết chỗ, không ghi được tệp thì báo lỗi', () => {
  failNextSave()
  expect(() => savePdf('nhan-kien.pdf', BYTES)).toThrow(expect.objectContaining({ code: 'PDF_SAVE_FAILED' }))
})

test('dựng PDF từ HTML, khổ A4 ngang', async () => {
  expect([...(await htmlToPdf('<h1>Báo cáo</h1>'))]).toEqual([0x25, 0x50, 0x44, 0x46])
  expect(expoPrint.printToFileAsync).toHaveBeenCalledWith({ html: '<h1>Báo cáo</h1>', width: 842, height: 595, base64: true })
})

test('máy không dựng được PDF, hay trả tệp rỗng, thì báo lỗi', async () => {
  expoPrint.printToFileAsync.mockRejectedValueOnce(new Error('webview'))
  await expect(htmlToPdf('<p></p>')).rejects.toMatchObject({ code: 'PDF_BUILD_FAILED' })
  expoPrint.printToFileAsync.mockResolvedValueOnce({ uri: 'file:///cache/print.pdf', numberOfPages: 0 })
  await expect(htmlToPdf('<p></p>')).rejects.toMatchObject({ code: 'PDF_BUILD_FAILED' })
})

test('in đúng tệp đã ghi', async () => {
  await printPdf('file:///cache/nhan-kien.pdf')
  expect(expoPrint.printAsync).toHaveBeenCalledWith({ uri: 'file:///cache/nhan-kien.pdf' })
})

test('người dùng đóng hộp in (iOS báo lỗi) không phải lỗi', async () => {
  expoPrint.printAsync.mockRejectedValueOnce(Object.assign(new Error('Printing did not complete'), { code: 'ERR_PRINT_INCOMPLETE' }))
  await expect(printPdf('file:///cache/nhan-kien.pdf')).resolves.toBeUndefined()
})

test('máy in hỏng thì báo lỗi', async () => {
  expoPrint.printAsync.mockRejectedValueOnce(new Error('no printer'))
  await expect(printPdf('file:///cache/nhan-kien.pdf')).rejects.toMatchObject({ code: 'PRINT_FAILED' })
})

test('chia sẻ tệp kèm kiểu PDF và tiêu đề', async () => {
  await sharePdf('file:///cache/nhan-kien.pdf', 'Chia sẻ nhãn')
  expect(expoSharing.shareAsync).toHaveBeenCalledWith('file:///cache/nhan-kien.pdf', {
    mimeType: 'application/pdf',
    UTI: 'com.adobe.pdf',
    dialogTitle: 'Chia sẻ nhãn',
  })
})

test('chia sẻ hỏng thì báo lỗi', async () => {
  expoSharing.shareAsync.mockRejectedValueOnce(new Error('busy'))
  await expect(sharePdf('file:///cache/nhan-kien.pdf', 'Chia sẻ nhãn')).rejects.toMatchObject({ code: 'SHARE_FAILED' })
})

test('máy không chia sẻ được thì nói không', async () => {
  expect(await canSharePdf()).toBe(true)
  setSharing(false)
  expect(await canSharePdf()).toBe(false)
})

test.each(['FileSystem', 'ExpoPrint'])('bản cài thiếu %s: không in được nhãn', (missing) => {
  withoutModule(missing)
  expect(supportsPdf()).toBe(false)
})

test('bản cài thiếu ExpoSharing: vẫn in được, chỉ không chia sẻ', async () => {
  withoutModule('ExpoSharing')
  expect(supportsPdf()).toBe(true)
  expect(await canSharePdf()).toBe(false)
})
