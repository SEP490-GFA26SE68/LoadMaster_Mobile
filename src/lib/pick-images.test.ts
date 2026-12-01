import { pickImages, takePhoto } from './pick-images'

const mockLaunch = jest.fn()
const mockCamera = jest.fn()
const mockPermission = jest.fn()
const mockResize = jest.fn()
const mockSave = jest.fn()

jest.mock('expo-image-picker', () => ({
  launchImageLibraryAsync: (options: object) => mockLaunch(options),
  launchCameraAsync: (options: object) => mockCamera(options),
  requestCameraPermissionsAsync: () => mockPermission(),
}))
jest.mock('expo-image-manipulator', () => ({
  SaveFormat: { JPEG: 'jpeg' },
  ImageManipulator: {
    manipulate: (uri: string) => {
      const context = {
        resize: (size: object) => {
          mockResize(uri, size)
          return context
        },
        renderAsync: async () => ({ saveAsync: (options: object) => mockSave(uri, options) }),
      }
      return context
    },
  },
}))

const asset = (uri: string, width: number, height: number) => ({ uri, width, height })

beforeEach(() => {
  mockLaunch.mockReset()
  mockCamera.mockReset()
  mockPermission.mockReset()
  mockPermission.mockResolvedValue({ granted: true })
  mockResize.mockReset()
  mockSave.mockReset()
  mockSave.mockImplementation(async (uri: string) => ({ uri, base64: `anh-${uri}` }))
})

test('đọc mỗi ảnh thành data URL JPEG đã nén', async () => {
  mockLaunch.mockResolvedValue({ canceled: false, assets: [asset('a', 800, 600), asset('b', 600, 800)] })
  expect(await pickImages(5)).toEqual(['data:image/jpeg;base64,anh-a', 'data:image/jpeg;base64,anh-b'])
  expect(mockLaunch).toHaveBeenCalledWith(expect.objectContaining({ mediaTypes: ['images'], allowsMultipleSelection: true, selectionLimit: 5 }))
  expect(mockSave).toHaveBeenCalledWith('a', { base64: true, compress: 0.6, format: 'jpeg' })
  expect(mockResize).not.toHaveBeenCalled()
})

test('ảnh lớn thu cạnh dài về 1.280 px, giữ tỉ lệ', async () => {
  mockLaunch.mockResolvedValue({ canceled: false, assets: [asset('ngang', 4000, 3000), asset('doc', 3000, 4000)] })
  await pickImages(5)
  expect(mockResize.mock.calls).toEqual([
    ['ngang', { width: 1280 }],
    ['doc', { height: 1280 }],
  ])
})

test('còn một chỗ thì chọn một ảnh; máy trả dư thì bỏ phần dư', async () => {
  mockLaunch.mockResolvedValue({ canceled: false, assets: [asset('a', 10, 10), asset('b', 10, 10)] })
  expect(await pickImages(1)).toEqual(['data:image/jpeg;base64,anh-a'])
  expect(mockLaunch).toHaveBeenCalledWith(expect.objectContaining({ allowsMultipleSelection: false }))
})

test('người dùng huỷ: không có ảnh nào', async () => {
  mockLaunch.mockResolvedValue({ canceled: true, assets: null })
  expect(await pickImages(5)).toEqual([])
})

test('ảnh không đọc được thì báo lỗi, không trả ảnh rỗng', async () => {
  mockLaunch.mockResolvedValue({ canceled: false, assets: [asset('a', 10, 10)] })
  mockSave.mockResolvedValue({ uri: 'a' })
  await expect(pickImages(5)).rejects.toThrow()
})

describe('chụp ảnh', () => {
  test('ảnh chụp thành data URL JPEG đã nén, cạnh dài 1.280 px', async () => {
    mockCamera.mockResolvedValue({ canceled: false, assets: [asset('chup', 3000, 4000)] })
    expect(await takePhoto()).toEqual({ kind: 'photo', dataUrl: 'data:image/jpeg;base64,anh-chup' })
    expect(mockResize).toHaveBeenCalledWith('chup', { height: 1280 })
    expect(mockCamera).toHaveBeenCalledWith(expect.objectContaining({ mediaTypes: ['images'] }))
  })

  test('chưa cho phép dùng camera: nói rõ, không mở camera', async () => {
    mockPermission.mockResolvedValue({ granted: false })
    expect(await takePhoto()).toEqual({ kind: 'denied' })
    expect(mockCamera).not.toHaveBeenCalled()
  })

  test('người dùng huỷ', async () => {
    mockCamera.mockResolvedValue({ canceled: true, assets: null })
    expect(await takePhoto()).toEqual({ kind: 'cancelled' })
  })
})
