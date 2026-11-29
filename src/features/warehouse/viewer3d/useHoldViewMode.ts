import { useCallback, useState } from 'react'

import type { Warehouse3DFailure } from './embed-bridge'

export type HoldViewModeName = '3d' | '2d'

type HoldViewState = { readonly mode: HoldViewModeName; readonly failure: Warehouse3DFailure | null }

const DEFAULT_STATE: HoldViewState = { mode: '3d', failure: null }

/**
 * Lựa chọn theo chuyến, trong bộ nhớ của lần chạy app: giữ qua các kiện của phiên và qua lần mở lại màn, mất khi tắt app. Không lưu bền —
 * máy khác hay lần chạy sau lại mở ở 3D, và khung 3D tự về 2D nếu máy không vẽ được.
 */
const modes = new Map<string, HoldViewState>()

/**
 * Cách xem vị trí kiện ở bước xếp của chuyến `tripId`: mặc định khung 3D. `choose` đổi giữa 3D và sơ đồ 2D; `fail` ghi lý do khung 3D
 * không dùng được — từ đó chuyến ở 2D tới hết lần chạy app, `choose('3d')` không bật lại.
 */
export function useHoldViewMode(tripId: string) {
  const [state, setState] = useState<HoldViewState>(() => modes.get(tripId) ?? DEFAULT_STATE)
  const [shownTrip, setShownTrip] = useState(tripId)
  // Cùng màn sang chuyến khác: đọc lựa chọn của chuyến đó
  let current = state
  if (shownTrip !== tripId) {
    current = modes.get(tripId) ?? DEFAULT_STATE
    setShownTrip(tripId)
    setState(current)
  }

  const save = useCallback(
    (next: HoldViewState) => {
      modes.set(tripId, next)
      setState(next)
    },
    [tripId],
  )

  const choose = useCallback(
    (mode: HoldViewModeName) => {
      const known = modes.get(tripId) ?? DEFAULT_STATE
      if (known.failure !== null || known.mode === mode) return
      save({ mode, failure: null })
    },
    [save, tripId],
  )

  const fail = useCallback(
    (reason: Warehouse3DFailure) => {
      if ((modes.get(tripId) ?? DEFAULT_STATE).failure !== null) return
      save({ mode: '2d', failure: reason })
    },
    [save, tripId],
  )

  return { mode: current.mode, failure: current.failure, choose, fail }
}
