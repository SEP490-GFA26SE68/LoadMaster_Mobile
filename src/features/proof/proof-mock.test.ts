import { getMockDb, resetMockDb } from '@/data/mock-db'
import { failure } from '@/test/driver-backend'
import { departLoadedTrip, DRIVER_EMAIL, LOADED_TRIP } from '@/test/driver-flow'
import { clearStored, signInAs } from '@/test/render'

import { mockProofApi } from './proof-mock'

const PHOTO = 'data:image/jpeg;base64,/9gB'
const SIGNATURE = 'data:image/png;base64,iVBORw=='
const STOP = { number: 1, ref: '1' }

describe('bằng chứng giao hàng — kho mẫu', () => {
  beforeEach(async () => {
    resetMockDb()
    clearStored()
    await signInAs(DRIVER_EMAIL)
  })

  test('lưu rồi đọc lại: đúng điểm, người nhận, tài xế; mở được từng ảnh', async () => {
    await departLoadedTrip({ arrive: true })
    const proof = mockProofApi()
    await expect(proof.fetchTripProofs(LOADED_TRIP)).resolves.toEqual([])
    await proof.saveProof(LOADED_TRIP, STOP, { photos: [PHOTO], signature: SIGNATURE, recipientName: ' Chị Hoa ' })

    const [row] = await proof.fetchTripProofs(LOADED_TRIP)
    expect(row).toMatchObject({ stopRef: '1', stopNumber: 1, recipientName: 'Chị Hoa', capturedBy: getMockDb().sessionUser()!.fullName })
    expect(row!.photoIds).toHaveLength(1)
    await expect(proof.fetchProofFile(LOADED_TRIP, row!.photoIds[0]!)).resolves.toBe(PHOTO)
    await expect(proof.fetchProofFile(LOADED_TRIP, row!.signatureId!)).resolves.toBe(SIGNATURE)
  })

  test('lưu lần nữa thay cả bộ cũ', async () => {
    await departLoadedTrip({ arrive: true })
    const proof = mockProofApi()
    await proof.saveProof(LOADED_TRIP, STOP, { photos: [PHOTO, PHOTO], signature: SIGNATURE, recipientName: 'Chị Hoa' })
    await proof.saveProof(LOADED_TRIP, STOP, { photos: [PHOTO], signature: null, recipientName: '' })
    const rows = await proof.fetchTripProofs(LOADED_TRIP)
    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({ photoIds: [expect.any(String)], signatureId: null })
    expect(rows[0]).not.toHaveProperty('recipientName')
  })

  test('xe chưa rời kho, chưa tới điểm, bản nháp trống: từ chối như máy chủ', async () => {
    const proof = mockProofApi()
    const draft = { photos: [PHOTO], signature: null, recipientName: '' }
    expect(await failure(() => proof.saveProof(LOADED_TRIP, STOP, draft))).toMatchObject({ code: 'GPS_TRIP_NOT_IN_TRANSIT' })
    await departLoadedTrip({ arrive: false })
    expect(await failure(() => proof.saveProof(LOADED_TRIP, STOP, draft))).toMatchObject({ code: 'DELIVERY_STOP_NOT_ARRIVED' })
    await getMockDb().arriveAtStop(LOADED_TRIP, 1)
    expect(await failure(() => proof.saveProof(LOADED_TRIP, STOP, { ...draft, photos: [] }))).toMatchObject({ code: 'DELIVERY_PROOF_EMPTY' })
    expect(await failure(() => proof.saveProof(LOADED_TRIP, { number: 9, ref: '9' }, draft))).toMatchObject({ code: 'DELIVERY_STOP_NOT_FOUND' })
  })

  test('mã ảnh lạ là không tìm thấy', async () => {
    expect(await failure(() => mockProofApi().fetchProofFile(LOADED_TRIP, 'x'))).toMatchObject({ code: 'DELIVERY_PROOF_FILE_NOT_FOUND' })
  })
})
