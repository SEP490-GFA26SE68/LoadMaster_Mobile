import { failNextSave, resetNativeMocks, savedFiles } from '@/test/native-mocks'

import { deviceFiles, memoryFiles, type DeviceFiles } from './device-files'

/* Kho tệp JSON nhỏ trên máy: bản sao để xem khi mất mạng và việc chờ gửi. Cùng một bộ hành vi cho bản ghi máy và bản trong bộ nhớ. */

beforeEach(() => resetNativeMocks())

describe.each<[string, () => DeviceFiles]>([
  ['ghi vào máy', () => deviceFiles()],
  ['trong bộ nhớ', () => memoryFiles()],
])('kho tệp %s', (_name, create) => {
  test('ghi rồi đọc lại đúng giá trị; chưa ghi thì không có', () => {
    const files = create()
    expect(files.read('copies/15', 'trips')).toBeUndefined()
    expect(files.write('copies/15', 'trips', { a: [1, 'hai'] })).toBe(true)
    expect(files.read('copies/15', 'trips')).toEqual({ a: [1, 'hai'] })
    files.write('copies/15', 'trips', { a: [] })
    expect(files.read('copies/15', 'trips')).toEqual({ a: [] })
  })

  test('liệt kê theo tên, mỗi thư mục riêng; xoá một tệp', () => {
    const files = create()
    files.write('outbox/15', '00000002-b', 2)
    files.write('outbox/15', '00000001-a', 1)
    files.write('outbox/16', '00000001-c', 3)
    expect(files.list('outbox/15')).toEqual(['00000001-a', '00000002-b'])
    files.remove('outbox/15', '00000001-a')
    files.remove('outbox/15', 'khong-co')
    expect(files.list('outbox/15')).toEqual(['00000002-b'])
    expect(files.list('outbox/99')).toEqual([])
  })

  test('xoá cả một nhánh không đụng nhánh khác', () => {
    const files = create()
    files.write('copies/15', 'trips', 1)
    files.write('copies/16', 'trips', 1)
    files.write('outbox/15', 'a', 1)
    files.clear('copies')
    files.clear('copies')
    expect(files.list('copies/15')).toEqual([])
    expect(files.read('copies/16', 'trips')).toBeUndefined()
    expect(files.list('outbox/15')).toEqual(['a'])
  })
})

test('máy hết chỗ: báo chưa ghi được, không ném', () => {
  failNextSave()
  expect(deviceFiles().write('outbox/15', 'a', 1)).toBe(false)
})

test('tệp hỏng (ghi dở) coi như không có', () => {
  const files = deviceFiles()
  files.write('copies/15', 'trips', { a: 1 })
  const [uri] = Object.keys(savedFiles())
  const { expoFileSystem } = jest.requireActual<typeof import('@/test/native-mocks')>('@/test/native-mocks')
  new expoFileSystem.File(uri ?? '').write('{"a":')
  expect(files.read('copies/15', 'trips')).toBeUndefined()
})
