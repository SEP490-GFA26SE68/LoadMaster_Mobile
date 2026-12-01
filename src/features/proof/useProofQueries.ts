import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import type { StopKey } from '@/features/driver/driver-model'
import { useDriverSupport } from '@/features/driver/useDriverQueries'

import { driverProofApi, tripProofApi } from './proof-api'
import type { ProofDraft, TripProof } from './proof-model'

/**
 * Khoá của tài xế nằm ngoài `['driver']`: mỗi lần dỡ một kiện không phải tải lại bằng chứng. Khoá của văn phòng nằm dưới chuyến như các thẻ
 * khác của Chi tiết chuyến.
 */
export const proofKeys = {
  driver: (tripId: string) => ['proofs', tripId] as const,
  trip: (tripId: string) => ['trips', tripId, 'proofs'] as const,
  file: (tripId: string, fileId: string) => ['proof-files', tripId, fileId] as const,
}

export type StopProof = {
  /** Máy chủ nhận bằng chứng và điểm đang lưu được. */
  readonly available: boolean
  readonly saved: TripProof | undefined
  /** Đã đọc được và điểm chưa có gì — đọc chưa xong hay đọc lỗi thì không nhắc. */
  readonly missing: boolean
}

/** Bằng chứng của điểm đang giao. `active`: xe đã tới điểm và chuyến đang chạy. */
export function useStopProof(tripId: string, stop: StopKey, active: boolean): StopProof {
  const { deliveryProof } = useDriverSupport()
  const available = deliveryProof && active
  const { data } = useQuery({
    queryKey: proofKeys.driver(tripId),
    queryFn: () => driverProofApi().fetchTripProofs(tripId),
    staleTime: 60_000,
    enabled: available,
  })
  const saved = data?.find((proof) => proof.stopRef === stop.ref)
  return { available, saved, missing: available && data !== undefined && saved === undefined }
}

/** Lưu thay cả bộ của điểm; xong khi màn đã đọc lại, để tờ đóng là thấy ngay dòng "Đã lưu". */
export function useSaveProof(tripId: string, stop: StopKey) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (draft: ProofDraft) => driverProofApi().saveProof(tripId, stop, draft),
    onSuccess: () => client.invalidateQueries({ queryKey: proofKeys.driver(tripId) }),
  })
}

/** Bằng chứng của cả chuyến cho điều phối viên, quản lý công ty. */
export function useTripProofs(tripId: string, enabled: boolean) {
  return useQuery({ queryKey: proofKeys.trip(tripId), queryFn: () => tripProofApi().fetchTripProofs(tripId), enabled })
}

/** Một ảnh hay chữ ký: mã tệp mới thì là tệp mới, nên không bao giờ cũ. */
export function useProofFile(tripId: string, fileId: string) {
  return useQuery({ queryKey: proofKeys.file(tripId, fileId), queryFn: () => tripProofApi().fetchProofFile(tripId, fileId), staleTime: Infinity })
}
