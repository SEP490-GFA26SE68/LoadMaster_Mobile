import { api, isApiError, type ApiClient } from '@/data/http'
import { isoFromBackend, withStatusCode } from '@/lib/office-backend'

import { dataUrlOfBytes } from './data-url'
import type { ProofApi } from './proof-api'
import { proofForm, type TripProof } from './proof-model'

/*
 * Nguồn máy chủ của bằng chứng giao hàng. Máy chủ cũ (404 không kèm mã) hoặc chưa có nơi lưu (`DELIVERY_PROOF_UNAVAILABLE`) là "chưa có
 * bằng chứng nào" — người đọc không phải thấy lỗi của một phần máy chủ chưa bật.
 */

type ProofFileDto = { readonly id: number; readonly kind: string }
type ProofDto = {
  readonly stopId: number
  readonly stopSequence: number
  readonly stopName: string | null
  readonly recipientName: string | null
  readonly capturedByName: string | null
  readonly capturedAt: string
  readonly files: readonly ProofFileDto[]
}

function textOf(value: string | null): string | undefined {
  const trimmed = value?.trim() ?? ''
  return trimmed === '' ? undefined : trimmed
}

function proofOf(dto: ProofDto): TripProof {
  const recipientName = textOf(dto.recipientName)
  const capturedBy = textOf(dto.capturedByName)
  const signature = dto.files.find((item) => item.kind === 'SIGNATURE')
  return {
    stopRef: String(dto.stopId),
    stopNumber: dto.stopSequence,
    stopName: dto.stopName ?? '',
    ...(recipientName === undefined ? {} : { recipientName }),
    ...(capturedBy === undefined ? {} : { capturedBy }),
    capturedAt: isoFromBackend(dto.capturedAt),
    photoIds: dto.files.filter((item) => item.kind === 'PHOTO').map((item) => String(item.id)),
    signatureId: signature === undefined ? null : String(signature.id),
  }
}

const notSupported = (error: unknown): boolean =>
  isApiError(error) && (error.code === 'DELIVERY_PROOF_UNAVAILABLE' || (error.status === 404 && error.code === 'SERVER_ERROR'))

const mimeOfBytes = (bytes: Uint8Array): string => (bytes[0] === 0x89 && bytes[1] === 0x50 ? 'image/png' : 'image/jpeg')

const proofsPath = (tripId: string) => `/api/trips/${encodeURIComponent(tripId)}/proofs`

export function httpProofApi({ client = api }: { readonly client?: () => ApiClient } = {}): ProofApi {
  return {
    async saveProof(_tripId, stop, draft) {
      const path = `/api/driver/stops/${encodeURIComponent(stop.ref)}/proof`
      await withStatusCode(client().postForm<ProofDto>(path, proofForm(draft)), { 413: 'DELIVERY_PROOF_FILE_TOO_LARGE' })
    },
    async fetchTripProofs(tripId) {
      try {
        const rows = await client().get<readonly ProofDto[]>(proofsPath(tripId))
        return rows.map(proofOf).sort((a, b) => a.stopNumber - b.stopNumber)
      } catch (error) {
        if (notSupported(error)) return []
        throw error
      }
    },
    async fetchProofFile(tripId, fileId) {
      const bytes = await client().download(`${proofsPath(tripId)}/files/${encodeURIComponent(fileId)}`, { accept: 'image/*' })
      return dataUrlOfBytes(bytes, mimeOfBytes(bytes))
    },
  }
}
