import { memoryFiles } from '@/data/device-files'
import { createDesk } from '@/features/driver/offline/desk'
import { fail, failure, fakeDriverBackend, file, ok, type Routes } from '@/test/driver-backend'

import { httpProofApi } from './proof-http'

const PHOTO = 'data:image/jpeg;base64,/9gB'

const PROOF = {
  stopId: 902,
  stopSequence: 2,
  stopName: 'Điện máy Xanh Biên Hoà',
  recipientName: 'Chị Hoa',
  capturedByName: 'Đặng Hoài Nam',
  capturedAt: '2026-10-16T02:20:00.123456Z',
  files: [
    { id: 31, kind: 'PHOTO', contentType: 'image/jpeg', sizeBytes: 120_000 },
    { id: 32, kind: 'PHOTO', contentType: 'image/jpeg', sizeBytes: 110_000 },
    { id: 33, kind: 'SIGNATURE', contentType: 'image/png', sizeBytes: 40_000 },
  ],
}

function server(routes: Routes) {
  const { calls, client } = fakeDriverBackend(routes)
  return { calls, proof: httpProofApi({ client: () => client }) }
}

describe('bằng chứng giao hàng — máy chủ', () => {
  const stop = { number: 2, ref: '902' }
  const draft = { photos: [PHOTO], signature: null, recipientName: 'Chị Hoa' }

  test('lưu: gửi multipart tới đúng điểm của máy chủ', async () => {
    const { calls, proof } = server({ 'POST /api/driver/stops/902/proof': () => ok(PROOF) })
    await proof.saveProof('41', stop, draft)
    expect(calls).toHaveLength(1)
    expect(calls[0]?.body).toBeInstanceOf(FormData)
    expect(calls[0]?.headers).not.toHaveProperty('Content-Type')
  })

  test('lưu bị từ chối: giữ mã của máy chủ; quá lớn (413) có mã riêng', async () => {
    const coded = server({ 'POST /api/driver/stops/902/proof': () => fail(400, 'DELIVERY_PROOF_FILE_INVALID') })
    expect(await failure(() => coded.proof.saveProof('41', stop, draft))).toMatchObject({ code: 'DELIVERY_PROOF_FILE_INVALID' })
    const large = server({ 'POST /api/driver/stops/902/proof': () => fail(413) })
    expect(await failure(() => large.proof.saveProof('41', stop, draft))).toMatchObject({ code: 'DELIVERY_PROOF_FILE_TOO_LARGE' })
  })

  test('mất mạng: bằng chứng nằm trên máy, sau việc khác ở điểm', async () => {
    const { calls, client } = fakeDriverBackend({})
    const desk = createDesk({ files: memoryFiles(), userId: () => '15', online: () => false })
    await desk.support(async () => ({ deliveryProof: true, offlineReplay: true }))
    await httpProofApi({ client: () => client, desk: () => desk }).saveProof('41', stop, draft)
    expect(calls).toEqual([])
    expect(desk.outbox.list()).toMatchObject([{ tripId: '41', stop, command: { kind: 'proof', draft } }])
  })

  test('đọc bằng chứng của chuyến: tách ảnh và chữ ký, giờ của máy chủ thành ISO', async () => {
    const { proof } = server({ 'GET /api/trips/TRIP-0041/proofs': () => ok([PROOF]) })
    await expect(proof.fetchTripProofs('TRIP-0041')).resolves.toEqual([
      {
        stopRef: '902',
        stopNumber: 2,
        stopName: 'Điện máy Xanh Biên Hoà',
        recipientName: 'Chị Hoa',
        capturedBy: 'Đặng Hoài Nam',
        capturedAt: '2026-10-16T02:20:00.123Z',
        photoIds: ['31', '32'],
        signatureId: '33',
      },
    ])
  })

  test('thiếu tên người nhận, người giao, chữ ký: bỏ trường đó', async () => {
    const { proof } = server({
      'GET /api/trips/41/proofs': () => ok([{ ...PROOF, recipientName: null, capturedByName: ' ', files: [PROOF.files[0]] }]),
    })
    const [row] = await proof.fetchTripProofs('41')
    expect(row).not.toHaveProperty('recipientName')
    expect(row).not.toHaveProperty('capturedBy')
    expect(row).toMatchObject({ photoIds: ['31'], signatureId: null })
  })

  test('máy chủ cũ (404 không kèm mã) hay chưa có nơi lưu: coi như không có bằng chứng', async () => {
    await expect(server({}).proof.fetchTripProofs('41')).resolves.toEqual([])
    const off = server({ 'GET /api/trips/41/proofs': () => fail(503, 'DELIVERY_PROOF_UNAVAILABLE') })
    await expect(off.proof.fetchTripProofs('41')).resolves.toEqual([])
  })

  test('lỗi khác vẫn là lỗi: không có chuyến, máy chủ hỏng', async () => {
    const missing = server({ 'GET /api/trips/41/proofs': () => fail(404, 'TRIP_NOT_FOUND') })
    expect(await failure(() => missing.proof.fetchTripProofs('41'))).toMatchObject({ code: 'TRIP_NOT_FOUND' })
    const broken = server({ 'GET /api/trips/41/proofs': () => fail(500) })
    expect(await failure(() => broken.proof.fetchTripProofs('41'))).toMatchObject({ status: 500 })
  })

  test('tải một ảnh: byte thành data URL, nhận JPEG hay PNG theo byte đầu', async () => {
    const { calls, proof } = server({
      'GET /api/trips/41/proofs/files/31': () => file([0xff, 0xd8, 0xff, 0xe0]),
      'GET /api/trips/41/proofs/files/33': () => file([0x89, 0x50, 0x4e, 0x47]),
    })
    await expect(proof.fetchProofFile('41', '31')).resolves.toBe('data:image/jpeg;base64,/9j/4A==')
    await expect(proof.fetchProofFile('41', '33')).resolves.toBe('data:image/png;base64,iVBORw==')
    expect(calls[0]?.headers.Accept).toContain('image/*')
  })
})
