import { useQueryClient } from '@tanstack/react-query'
import { useMemo, useState } from 'react'

import type { VerifyCandidate, VerifyController, VerifyOutcome } from '@/components/verify/verify-types'
import { lookupKeys } from '@/features/lookup/useLookupQueries'
import type { ScenePlacement } from '@/features/viewer3d/scene-input'
import { dataErrorMessage, useT } from '@/lib/i18n'
import { resolveVerifyCode, type LabelVerifyMethod, type TripLabel } from '@/lib/mock-db'
import { codeForStopPeer, remainingOfStop } from '@/lib/scan-stop'

import { confirmStagingByQr, fetchTripLabels } from '../warehouse-api'
import { useWarehouseLabels, warehouseKeys } from '../useWarehouseQueries'

type StagingStopVerifyInput = {
  readonly tripId: string
  readonly placements: readonly ScenePlacement[]
  readonly pending: readonly ScenePlacement[]
}

/**
 * Tờ **quét hoặc gõ mã để soạn cả điểm**: một nhãn của điểm giao thì soạn hết kiện còn lại của điểm đó, không cần thứ tự. Tờ đối chiếu
 * từng kiện (`useStagingVerify`) giữ nguyên — xác nhận tay chỉ có ở tờ đó.
 */
export function useStagingStopVerify({ tripId, placements, pending }: StagingStopVerifyInput): VerifyController {
  const t = useT()
  const client = useQueryClient()
  const labelsQuery = useWarehouseLabels(tripId)
  const [open, setOpen] = useState(false)
  const [result, setResult] = useState<VerifyOutcome | null>(null)
  const [busy, setBusy] = useState(false)

  const nameById = useMemo(() => new Map(placements.map((placement) => [placement.id, placement.name])), [placements])
  const candidates = useMemo(
    (): VerifyCandidate[] =>
      pending.map((placement) => ({
        id: placement.id,
        label: placement.id,
        name: placement.name,
        description: t('common.stop', { number: placement.stop }),
      })),
    [pending, t],
  )

  function setOpenState(next: boolean) {
    setResult(null)
    setOpen(next)
  }

  function recorded(ids: readonly string[], waiting: readonly string[], outcome: VerifyOutcome) {
    setResult(outcome)
    const done = new Set(ids)
    if (waiting.length > 0 && waiting.every((item) => done.has(item))) setOpenState(false)
  }

  async function labelsOf(): Promise<readonly TripLabel[]> {
    return labelsQuery.data ?? client.fetchQuery({ queryKey: warehouseKeys.labels(tripId), queryFn: () => fetchTripLabels(tripId) })
  }

  async function settle() {
    await client.invalidateQueries({ queryKey: warehouseKeys.trip(tripId) })
    void client.invalidateQueries({ queryKey: warehouseKeys.trips })
    void client.invalidateQueries({ queryKey: lookupKeys.all })
  }

  async function verify(method: LabelVerifyMethod, code: string): Promise<boolean> {
    const waiting = pending.map((placement) => placement.id)
    setResult(null)
    setBusy(true)
    try {
      const labels = await labelsOf()
      const match = resolveVerifyCode(labels, code, method)
      if (match.kind !== 'matched') {
        const { packageInstanceId: id, alreadyStaged } = await confirmStagingByQr(tripId, { method, code })
        await settle()
        const params = { id, name: nameById.get(id) ?? '' }
        recorded(
          [id],
          waiting,
          alreadyStaged
            ? { tone: 'warning', message: t('warehouse.staging.alreadyStaged', params) }
            : { tone: 'success', message: t('warehouse.staging.lastStaged', params) },
        )
        return true
      }
      const stop = match.label.deliveryStop
      const batch = remainingOfStop(pending, (placement) => placement.stop, stop)
      if (batch.length === 0) {
        const { packageInstanceId: id, alreadyStaged } = await confirmStagingByQr(tripId, { method, code })
        await settle()
        recorded(
          [id],
          waiting,
          alreadyStaged
            ? { tone: 'warning', message: t('warehouseStaging.stopAlreadyDone', { stop, leftover: waiting.length }) }
            : { tone: 'success', message: t('warehouse.staging.lastStaged', { id, name: nameById.get(id) ?? '' }) },
        )
        return true
      }
      const ids: string[] = []
      let newly = 0
      for (const placement of batch) {
        const label = labels.find((item) => item.packageInstanceId === placement.id)
        const token = placement.id === match.label.packageInstanceId ? code : label === undefined ? undefined : sendCodeOf(label, method)
        const { packageInstanceId: id, alreadyStaged } = await confirmStagingByQr(tripId, { method, code: token ?? placement.id })
        ids.push(id)
        if (!alreadyStaged) newly += 1
      }
      await settle()
      const leftover = waiting.filter((id) => !ids.includes(id)).length
      const last = ids.at(-1) ?? match.label.packageInstanceId
      const lastName = { id: last, name: nameById.get(last) ?? '' }
      const count = newly || ids.length
      recorded(ids, waiting, {
        tone: 'success',
        message:
          count <= 1
            ? t('warehouse.staging.lastStaged', lastName)
            : leftover === 0
              ? t('warehouseStaging.stopStagedDone', { count, stop })
              : t('warehouseStaging.stopStaged', { count, stop, leftover }),
      })
      return true
    } catch (error) {
      await settle()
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
