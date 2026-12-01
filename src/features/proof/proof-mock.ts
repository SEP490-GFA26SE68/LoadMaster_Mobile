import { ApiError } from '@/data/http'
import { getMockDb } from '@/data/mock-db'
import type { MockDb, Trip } from '@/lib/mock-db'

import type { ProofApi } from './proof-api'
import { canSaveProof, type TripProof } from './proof-model'

/*
 * Nguồn kho mẫu: kho chép từ web chưa có bằng chứng giao hàng, nên app giữ riêng theo từng kho (kho dựng lại là mất). Luật và mã lỗi như
 * máy chủ: xe đã rời kho, đã tới điểm, điểm chưa hoàn tất, có ít nhất một ảnh hoặc chữ ký. Chuyến đọc qua kho nên phạm vi công ty theo phiên;
 * tài xế chỉ chạm được chuyến của mình.
 */

type Store = { readonly proofs: Map<string, TripProof[]>; readonly files: Map<string, string>; nextFile: number }

const stores = new WeakMap<MockDb, Store>()

function storeOf(db: MockDb): Store {
  const found = stores.get(db)
  if (found !== undefined) return found
  const created: Store = { proofs: new Map(), files: new Map(), nextFile: 1 }
  stores.set(db, created)
  return created
}

async function readableTrip(db: MockDb, tripId: string): Promise<Trip> {
  const trip = await db.getTrip(tripId)
  const viewer = db.sessionUser()
  if (viewer?.role === 'driver' && trip.driverId !== viewer.id) throw new ApiError('NOT_FOUND')
  return trip
}

function keep(store: Store, dataUrl: string): string {
  const id = `PF-${String(store.nextFile++).padStart(3, '0')}`
  store.files.set(id, dataUrl)
  return id
}

export function mockProofApi(): ProofApi {
  return {
    async saveProof(tripId, stop, draft) {
      const db = getMockDb()
      const trip = await readableTrip(db, tripId)
      if (trip.phase !== 'delivering') throw new ApiError('GPS_TRIP_NOT_IN_TRANSIT')
      const tripStop = trip.stops[stop.number - 1]
      const progress = trip.delivery?.stops.find((item) => item.number === stop.number)
      if (tripStop === undefined) throw new ApiError('DELIVERY_STOP_NOT_FOUND')
      if (progress?.completedAt !== undefined) throw new ApiError('DELIVERY_STOP_ALREADY_COMPLETED')
      if (progress?.arrivedAt === undefined) throw new ApiError('DELIVERY_STOP_NOT_ARRIVED')
      if (!canSaveProof(draft)) throw new ApiError('DELIVERY_PROOF_EMPTY')

      const store = storeOf(db)
      const rows = store.proofs.get(tripId) ?? []
      const replaced = rows.find((row) => row.stopNumber === stop.number)
      for (const id of replaced === undefined ? [] : [...replaced.photoIds, replaced.signatureId]) {
        if (id !== null) store.files.delete(id)
      }
      const recipientName = draft.recipientName.trim()
      const capturedBy = db.sessionUser()?.fullName
      const saved: TripProof = {
        stopRef: stop.ref,
        stopNumber: stop.number,
        stopName: tripStop.name,
        ...(recipientName === '' ? {} : { recipientName }),
        ...(capturedBy === undefined ? {} : { capturedBy }),
        capturedAt: new Date().toISOString(),
        photoIds: draft.photos.map((photo) => keep(store, photo)),
        signatureId: draft.signature === null ? null : keep(store, draft.signature),
      }
      const others = rows.filter((row) => row.stopNumber !== stop.number)
      store.proofs.set(
        tripId,
        [...others, saved].sort((a, b) => a.stopNumber - b.stopNumber),
      )
    },
    async fetchTripProofs(tripId) {
      const db = getMockDb()
      await readableTrip(db, tripId)
      return [...(storeOf(db).proofs.get(tripId) ?? [])]
    },
    async fetchProofFile(tripId, fileId) {
      const db = getMockDb()
      await readableTrip(db, tripId)
      const file = storeOf(db).files.get(fileId)
      if (file === undefined) throw new ApiError('DELIVERY_PROOF_FILE_NOT_FOUND')
      return file
    },
  }
}
