import { useQueryClient } from '@tanstack/react-query'
import { useMemo, useState } from 'react'

import type { VerifyCandidate, VerifyController } from '@/components/verify/verify-types'
import { lookupKeys } from '@/features/lookup/useLookupQueries'
import { dataErrorMessage, useT } from '@/lib/i18n'
import type { LabelVerifyMethod } from '@/lib/mock-db'
import { codeForStopPeer, consecutiveOfStop } from '@/lib/scan-stop'

import { placementLabel } from '../server-loading'
import { confirmServerPlacement } from '../warehouse-server-api'
import { codeMatches, type ServerLoadingSession, type ServerPlacement } from '../warehouse-server-model'
import { serverStopText } from './ServerPackageSummary'
import { serverWarehouseKeys } from './useServerWarehouseQueries'
import type { LoadFlash } from './useServerLoadVerify'

/**
 * Tờ **quét hoặc gõ mã để xếp cả điểm** ở phiên máy chủ: một nhãn của điểm đang xếp thì xếp hết dải kiện còn lại của điểm đó (đúng thứ tự
 * F-13). Tờ đối chiếu từng kiện (`useServerLoadVerify`) giữ nguyên.
 */
export function useServerLoadStopVerify(
  tripId: string,
  session: ServerLoadingSession,
  current: ServerPlacement | undefined,
  onRecorded: (flash: LoadFlash) => void,
): VerifyController {
  const t = useT()
  const client = useQueryClient()
  const [open, setOpen] = useState(false)
  const [result, setOpenResult] = useState<VerifyController['result']>(null)
  const [busy, setBusy] = useState(false)

  if (current === undefined && (open || result !== null)) {
    setOpen(false)
    setOpenResult(null)
  }
  const candidates = useMemo(
    (): VerifyCandidate[] =>
      current === undefined ? [] : [{ id: current.id, label: placementLabel(current), name: current.name, description: serverStopText(current, t) }],
    [current, t],
  )

  function setOpenState(next: boolean) {
    setOpenResult(null)
    setOpen(next)
  }

  async function verify(method: LabelVerifyMethod, code: string): Promise<boolean> {
    setOpenResult(null)
    if (current === undefined) return false
    const scanned = session.placements.find((item) => item.packageId !== null && codeMatches(item, code, method))
    if (scanned === undefined || scanned.stopSequence !== current.stopSequence) {
      if (!codeMatches(current, code, method)) {
        setOpenResult({ tone: 'error', message: t('serverWarehouse.session.codeUnmatched', { code: code.trim(), name: current.name }) })
        return false
      }
    }
    const stop = current.stopSequence
    const pending = session.placements.filter((placement) => session.outcomes[placement.id] === undefined)
    const batch = stop === null ? [current] : consecutiveOfStop(pending, (placement) => placement.stopSequence, stop)
    if (batch.length === 0) {
      setOpenResult({ tone: 'error', message: t('serverWarehouse.session.codeUnmatched', { code: code.trim(), name: current.name }) })
      return false
    }
    setBusy(true)
    try {
      let last = current
      let sessionNow = session
      for (const placement of batch) {
        const token = placement.id === scanned?.id ? code : sendCodeOf(placement, method)
        sessionNow = await confirmServerPlacement(tripId, placement.id, { method, code: token ?? code })
        last = placement
      }
      client.setQueryData(serverWarehouseKeys.session(tripId), sessionNow)
      void client.invalidateQueries({ queryKey: serverWarehouseKeys.trips })
      void client.invalidateQueries({ queryKey: lookupKeys.all })
      setOpenState(false)
      onRecorded({
        tone: 'success',
        message:
          batch.length <= 1
            ? t('serverWarehouse.session.confirmed', { name: last.name })
            : t('warehouseServer.stopLoaded', { count: batch.length, stop: stop ?? '' }),
      })
      return true
    } catch (error) {
      void client.invalidateQueries({ queryKey: serverWarehouseKeys.session(tripId) })
      setOpen(true)
      setOpenResult({ tone: 'error', message: dataErrorMessage(error, t) })
      return false
    } finally {
      setBusy(false)
    }
  }

  return {
    open,
    setOpen: setOpenState,
    pending: busy,
    result,
    candidates,
    verify,
    confirmManually: async () => false,
  }
}
