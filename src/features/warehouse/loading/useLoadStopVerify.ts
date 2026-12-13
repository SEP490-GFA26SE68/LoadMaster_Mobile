import { useQueryClient } from '@tanstack/react-query'
import { useMemo, useState } from 'react'

import type { VerifyCandidate, VerifyController, VerifyOutcome } from '@/components/verify/verify-types'
import { lookupKeys } from '@/features/lookup/useLookupQueries'
import type { ViewerSceneModel } from '@/features/viewer3d/scene-input'
import { dataErrorMessage, useT, type TFunction } from '@/lib/i18n'
import { resolveVerifyCode, type LabelVerifyMethod, type TripLabel } from '@/lib/mock-db'
import { codeForStopPeer, consecutiveOfStop } from '@/lib/scan-stop'

import { confirmLoadingByQr, fetchTripLabels } from '../warehouse-api'
import { useConfirmLoadingByQrMutation, useWarehouseLabels, warehouseKeys } from '../useWarehouseQueries'

function wrongPackage(error: unknown): { readonly expected: string; readonly scanned: string } | undefined {
  if (typeof error !== 'object' || error === null) return undefined
  const { code, params } = error as { code?: unknown; params?: Record<string, unknown> }
  if (code !== 'WRONG_PACKAGE_SCANNED') return undefined
  const expected = params?.expected
  const scanned = params?.scanned
  return typeof expected === 'string' && typeof scanned === 'string' ? { expected, scanned } : undefined
}

function errorMessage(error: unknown, names: ReadonlyMap<string, string>, t: TFunction): string {
  const wrong = wrongPackage(error)
  if (wrong === undefined) return dataErrorMessage(error, t)
  return t('warehouse.scan.wrongPackage', {
    scanned: wrong.scanned,
    scannedName: names.get(wrong.scanned) ?? wrong.scanned,
    expected: wrong.expected,
    expectedName: names.get(wrong.expected) ?? wrong.expected,
  })
}

type LoadStopVerifyOptions = {
  readonly tripId: string
  readonly model: Pick<ViewerSceneModel, 'placements' | 'unplaced'>
  readonly pending: ViewerSceneModel['placements']
  readonly onConfirmed: (id: string, nextStep: number | undefined, manual: boolean) => void
}

/**
 * Tờ **quét hoặc gõ mã để xếp cả điểm**: một nhãn của điểm đang xếp thì xếp hết dải kiện còn lại của điểm đó (đúng thứ tự F-13). Tờ đối
 * chiếu từng kiện (`useLoadVerify`) giữ nguyên — xác nhận tay chỉ có ở tờ đó.
 */
export function useLoadStopVerify({ tripId, model, pending, onConfirmed }: LoadStopVerifyOptions): VerifyController {
  const t = useT()
  const client = useQueryClient()
  const labelsQuery = useWarehouseLabels(tripId)
  const scan = useConfirmLoadingByQrMutation(tripId)
  const [open, setOpen] = useState(false)
  const [result, setResult] = useState<VerifyOutcome | null>(null)
  const [busy, setBusy] = useState(false)

  const names = useMemo(
    () => new Map([...model.unplaced, ...model.placements].map((item) => [item.id, item.name] as const)),
    [model.unplaced, model.placements],
  )

  const [current] = pending
  if (current === undefined && (open || result !== null)) {
    setOpen(false)
    setResult(null)
  }
  const candidates = useMemo(
    (): VerifyCandidate[] =>
      current === undefined ? [] : [{ id: current.id, label: current.id, name: current.name, description: t('common.stop', { number: current.stop }) }],
    [current, t],
  )

  function setOpenState(next: boolean) {
    setResult(null)
    setOpen(next)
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
    setResult(null)
    if (current === undefined) return false
    setBusy(true)
    try {
      const labels = await labelsOf()
      const match = resolveVerifyCode(labels, code, method)
      if (match.kind !== 'matched' || current.stop !== match.label.deliveryStop) {
        await scan.mutateAsync({ method, code })
        setOpenState(false)
        onConfirmed(match.kind === 'matched' ? match.label.packageInstanceId : current.id, pending[1]?.step, false)
        return true
      }
      const batch = consecutiveOfStop(pending, (placement) => placement.stop, match.label.deliveryStop)
      if (batch.length === 0) {
        await scan.mutateAsync({ method, code })
        setOpenState(false)
        onConfirmed(current.id, pending[1]?.step, false)
        return true
      }
      let lastId = current.id
      for (const placement of batch) {
        const label = labels.find((item) => item.packageInstanceId === placement.id)
        const token = placement.id === match.label.packageInstanceId ? code : label === undefined ? undefined : sendCodeOf(label, method)
        const { packageInstanceId } = await confirmLoadingByQr(tripId, { method, code: token ?? placement.id })
        lastId = packageInstanceId
      }
      await settle()
      const nextStep = pending[batch.length]?.step
      setOpenState(false)
      onConfirmed(lastId, nextStep, false)
      return true
    } catch (error) {
      await settle()
      setOpen(true)
      setResult({ tone: 'error', message: errorMessage(error, names, t) })
      return false
    } finally {
      setBusy(false)
    }
  }

  return {
    open,
    setOpen: setOpenState,
    candidates,
    result,
    pending: busy || scan.isPending,
    verify,
    confirmManually: async () => false,
  }
}
