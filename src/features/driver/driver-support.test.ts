import { backend, fail, failure, ok } from '@/test/driver-backend'

import { mockDriverApi } from './driver-mock'

describe('việc máy chủ đã bật cho tài xế (GET /api/driver/capabilities)', () => {
  test('đọc đúng hai cờ của máy chủ', async () => {
    const { driver, calls } = backend({ 'GET /api/driver/capabilities': () => ok({ deliveryProof: true, offlineReplay: false }) })
    await expect(driver.fetchSupport()).resolves.toEqual({ deliveryProof: true, offlineReplay: false })
    expect(calls).toHaveLength(1)
  })

  test('máy chủ cũ chưa có endpoint: không bật gì, không phải lỗi', async () => {
    const { driver } = backend({})
    await expect(driver.fetchSupport()).resolves.toEqual({ deliveryProof: false, offlineReplay: false })
  })

  test('cờ vắng hay lạ là chưa bật', async () => {
    const { driver } = backend({ 'GET /api/driver/capabilities': () => ok({ deliveryProof: 'yes' }) })
    await expect(driver.fetchSupport()).resolves.toEqual({ deliveryProof: false, offlineReplay: false })
  })

  test('lỗi tạm thời vẫn là lỗi: không kết luận "chưa bật" từ một lần mất mạng', async () => {
    const { driver } = backend({ 'GET /api/driver/capabilities': () => fail(500) })
    expect(await failure(() => driver.fetchSupport())).toMatchObject({ status: 500 })
  })

  test('kho mẫu lưu được ảnh và chữ ký, không có hàng chờ gửi lại', async () => {
    await expect(mockDriverApi().fetchSupport()).resolves.toEqual({ deliveryProof: true, offlineReplay: false })
  })
})
