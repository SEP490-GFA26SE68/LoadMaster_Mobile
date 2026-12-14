import { useQueryClient } from '@tanstack/react-query'
import { useMemo, useState } from 'react'

import type { VerifyCandidate, VerifyController, VerifyOutcome } from '@/components/verify/verify-types'
import { lookupKeys } from '@/features/lookup/useLookupQueries'
import { dataErrorMessage, useT } from '@/lib/i18n'
import type { LabelVerifyMethod } from '@/lib/mock-db'
import { codeForStopPeer, remainingOfStop } from '@/lib/scan-stop'

import { placementLabel, type ServerStagingView } from '../server-loading'
import { stageServerPackage } from '../warehouse-server-api'
import { codeMatches, type ServerLoadingSession } from '../warehouse-server-model'
import { serverStopText } from './ServerPackageSummary'
import { serverWarehouseKeys } from './useServerWarehouseQueries'

/**
 * Tờ **quét hoặc gõ mã để soạn cả điểm** ở phiên máy chủ: một nhãn thì soạn hết kiện còn lại của cùng điểm giao. Tờ đối chiếu từng kiện
 * (`useServerStagingVerify`) giữ nguyên.
 */
export function useServerStagingStopVerify(tripId: string, session: ServerLoadingSession, view: ServerStagingView): VerifyController {
  const t = useT()
  const client = useQueryClient()
  const [open, setOpen] = useState(false)
  const [result, setResult] = useState<VerifyOutcome | null>(null)
  const [busy, setBusy] = useState(false)

  const candidates = useMemo(
    (): VerifyCandidate[] =>
      view.pending
        .filter((row) => !row.manualPending)
        .map(({ placement }) => ({ id: placement.id, label: placementLabel(placement), name: placement.name, description: serverStopText(placement, t) })),
    [view.pending, t],
  )

  function setOpenState(next: boolean) {
    setResult(null)
    setOpen(next)
  }

  async function verify(method: LabelVerifyMethod, code: string): Promise<boolean> {
    setResult(null)
    const scanned = session.placements.find((item) => item.packageId !== null && codeMatches(item, code, method))
    if (scanned?.packageId == null) {
      setResult({ tone: 'error', message: t('serverWarehouse.staging.codeUnknown', { code: code.trim() }) })
      return false
    }
    const stop = scanned.stopSequence
    const waiting = view.pending.filter((row) => !row.manualPending)
    const batch =
      stop === null ? waiting.filter((row) => row.placement.id === scanned.id) : remainingOfStop(waiting, (row) => row.placement.stopSequence, stop)
    if (batch.length === 0) {
      try {
        const { alreadyStaged } = await stageServerPackage(tripId, scanned.packageId, { method, code })
        await client.invalidateQueries({ queryKey: serverWarehouseKeys.session(tripId) })
        const params = { id: placementLabel(scanned), name: scanned.name }
        setResult(
          alreadyStaged
            ? { tone: 'warning', message: t('warehouseStaging.stopAlreadyDone', { stop: stop ?? '', leftover: waiting.length }) }
            : { tone: 'success', message: t('warehouse.staging.lastStaged', params) },
        )
        return true
      } catch (error) {
        setResult({ tone: 'error', message: dataErrorMessage(error, t) })
        return false
      }
    }
    setBusy(true)
    try {
      let last = scanned
      let newly = 0
      let sessionNow = session
      for (const row of batch) {
        const { placement } = row
        if (placement.packageId == null) continue
        const token = placement.id === scanned.id ? code : sendCodeOf(placement, method)
        const { session: next, alreadyStaged } = await stageServerPackage(tripId, placement.packageId, { method, code: token ?? code })
        sessionNow = next
        last = placement
        if (!alreadyStaged) newly += 1
      }
      client.setQueryData(serverWarehouseKeys.session(tripId), sessionNow)
      void client.invalidateQueries({ queryKey: serverWarehouseKeys.trips })
      void client.invalidateQueries({ queryKey: lookupKeys.all })
      const leftover = waiting.filter((row) => !batch.some((item) => item.placement.id === row.placement.id)).length
      const count = newly || batch.length
      const params = { id: placementLabel(last), name: last.name }
      setResult({
        tone: 'success',
        message:
          count <= 1
            ? t('warehouse.staging.lastStaged', params)
            : leftover === 0
              ? t('warehouseStaging.stopStagedDone', { count, stop: stop ?? '' })
              : t('warehouseStaging.stopStaged', { count, stop: stop ?? '', leftover }),
      })
      return true
    } catch (error) {
      void client.invalidateQueries({ queryKey: serverWarehouseKeys.session(tripId) })
      setOpen(true)
      setResult({ tone: 'error', message: dataErrorMessage(error, t) })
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
