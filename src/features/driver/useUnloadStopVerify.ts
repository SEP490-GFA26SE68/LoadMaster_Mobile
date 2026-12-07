import { useState } from 'react'

import type { VerifyCandidate, VerifyController, VerifyOutcome } from '@/components/verify/verify-types'
import { dataErrorMessage, useT, type TFunction } from '@/lib/i18n'
import type { LabelVerifyMethod } from '@/lib/mock-db'

import type { StopScreen } from './driver-model'
import { useConfirmUnloadStopMutation } from './useDriverQueries'

function wrongStop(error: unknown): { readonly id: string; readonly stop: number } | undefined {
  if (typeof error !== 'object' || error === null) return undefined
  const { code, params } = error as { code?: unknown; params?: Record<string, unknown> }
  if (code !== 'QR_WRONG_STOP') return undefined
  const id = params?.packageInstanceId
  const stop = params?.stopNumber
  return typeof id === 'string' && typeof stop === 'number' ? { id, stop } : undefined
}

function errorMessage(error: unknown, screen: StopScreen, t: TFunction): string {
  const wrong = wrongStop(error)
  if (wrong === undefined) return dataErrorMessage(error, t)
  return t('driver.scan.wrongStop', {
    id: wrong.id,
    name: screen.names[wrong.id] ?? wrong.id,
    stop: wrong.stop,
    stopName: screen.stops.find((stop) => stop.number === wrong.stop)?.name ?? '',
  })
}

/**
 * Tờ **quét hoặc gõ mã để dỡ cả điểm**: một nhãn của điểm đang giao thì dỡ hết kiện còn lại của điểm đó. Tờ đối chiếu từng kiện
 * (`useUnloadVerify`) giữ nguyên — xác nhận tay chỉ có ở tờ đó.
 */
export function useUnloadStopVerify(tripId: string, screen: StopScreen): VerifyController {
  const t = useT()
  const scan = useConfirmUnloadStopMutation(tripId)
  const [open, setOpen] = useState(false)
  const [result, setResult] = useState<VerifyOutcome | null>(null)

  const candidates: VerifyCandidate[] = screen.items
    .filter((item) => !item.unloaded && !item.returned)
    .map((item) => ({ id: item.id, label: item.label, name: item.name, description: t('driver.item.order', { order: item.unloadingOrder }) }))

  function setOpenState(next: boolean) {
    setResult(null)
    setOpen(next)
  }

  function recorded(ids: readonly string[], waiting: readonly string[], outcome: VerifyOutcome) {
    setResult(outcome)
    const done = new Set(ids)
    if (waiting.length > 0 && waiting.every((item) => done.has(item))) setOpenState(false)
  }

  function recordedOutcome(ids: readonly string[]): VerifyOutcome {
    if (ids.length > 1) return { tone: 'success', message: t('driver.scan.stopUnloaded', { count: ids.length, number: screen.stop.number }) }
    const id = ids[0] ?? ''
    const item = screen.items.find((entry) => entry.id === id)
    const label = item?.label ?? id
    const name = item?.name ?? screen.names[id] ?? ''
    return { tone: 'success', message: t('driver.scan.lastUnloaded', { id: label, name }) }
  }

  async function verify(method: LabelVerifyMethod, code: string): Promise<boolean> {
    const waiting = candidates.map((candidate) => candidate.id)
    setResult(null)
    try {
      const { ids } = await scan.mutateAsync({ stop: screen.stop, method, code })
      recorded(ids, waiting, recordedOutcome(ids))
      return true
    } catch (error) {
      setOpen(true)
      setResult({ tone: 'error', message: errorMessage(error, screen, t) })
      return false
    }
  }

  return {
    open,
    setOpen: setOpenState,
    candidates,
    result,
    pending: scan.isPending,
    verify,
    confirmManually: async () => false,
  }
}
