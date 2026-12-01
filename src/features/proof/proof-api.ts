/**
 * Hàm → endpoint backend; mỗi nguồn là một adapter (`proof-mock.ts` kho mẫu, `proof-http.ts` backend).
 *   saveProof         POST /api/driver/stops/{stopId}/proof (multipart)
 *   fetchTripProofs   GET  /api/trips/{id}/proofs
 *   fetchProofFile    GET  /api/trips/{id}/proofs/files/{fileId}
 */
import { createAdapter } from '@/data/adapter'
import type { StopKey } from '@/features/driver/driver-model-stop'

import { httpProofApi } from './proof-http'
import { mockProofApi } from './proof-mock'
import type { ProofDraft, TripProof } from './proof-model'

/** Hợp đồng bằng chứng giao hàng (ảnh, chữ ký, tên người nhận của từng điểm). */
export type ProofApi = {
  /** Lưu **thay cả bộ** của điểm; chỉ khi xe đã tới điểm và điểm chưa hoàn tất. */
  saveProof(tripId: string, stop: StopKey, draft: ProofDraft): Promise<void>
  /** Bằng chứng của chuyến theo thứ tự điểm; nguồn không có tính năng này thì không có dòng nào. */
  fetchTripProofs(tripId: string): Promise<TripProof[]>
  /** Một ảnh hoặc chữ ký, dạng data URL. */
  fetchProofFile(tripId: string, fileId: string): Promise<string>
}

const sources = { mock: mockProofApi, http: () => httpProofApi() }

/** Tài xế lưu và đọc lại bằng chứng của chuyến mình. */
export const driverProofApi = createAdapter<ProofApi>('driver', sources)
/** Điều phối viên, quản lý công ty xem ở Chi tiết chuyến. */
export const tripProofApi = createAdapter<ProofApi>('trips', sources)
