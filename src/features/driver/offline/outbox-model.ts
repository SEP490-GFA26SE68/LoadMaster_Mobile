import type { ProofDraft } from '@/features/proof/proof-model'
import type { DeliveryIssueKind, LabelVerifyMethod, ManualConfirmReason } from '@/lib/mock-db'

import type { CurrentStopDto, StopPackageDto } from '../driver-http-dto'
import { withUnloaded } from '../driver-http-stop'
import type { StopKey } from '../driver-model'

/** Một việc của tài xế ở điểm giao, đủ để gửi lên máy chủ lúc nào cũng được: mã quét đã đổi thành mã kiện, `label` là mã in trên nhãn. */
export type StopCommand =
  | { readonly kind: 'arrive' }
  | { readonly kind: 'unload'; readonly packageId: number; readonly label: string; readonly method: LabelVerifyMethod }
  | { readonly kind: 'manual'; readonly packageId: number; readonly label: string; readonly reason: ManualConfirmReason; readonly note: string | null }
  | { readonly kind: 'issue'; readonly packageId: number; readonly label: string; readonly issue: DeliveryIssueKind; readonly note: string | null }
  | { readonly kind: 'proof'; readonly draft: ProofDraft }
  | { readonly kind: 'complete' }

/** Máy chủ đã từ chối việc này: mã lỗi có câu ở từ điển. */
export type OutboxError = { readonly code: string; readonly params?: Readonly<Record<string, string | number>> }

/** Một việc chờ gửi. `id` là khoá chống ghi trùng của máy chủ, giữ nguyên qua mọi lần gửi lại. */
export type OutboxItem = {
  readonly id: string
  readonly seq: number
  /** Lúc tài xế làm việc đó (ISO, giờ UTC): máy chủ ghi theo giờ này, không theo lúc có mạng lại. */
  readonly occurredAt: string
  readonly tripId: string
  readonly stop: StopKey
  readonly stopName: string
  readonly command: StopCommand
  /** Có khi máy chủ đã từ chối: việc đứng lại chờ tài xế quyết. */
  readonly error?: OutboxError
}

const pendingAt = (items: readonly OutboxItem[], stopRef: string) => items.filter((item) => item.error === undefined && item.stop.ref === stopRef)

/**
 * Điểm giao máy chủ trả lần cuối, cộng các việc còn chờ gửi của đúng điểm đó. `queued`: mã các kiện có việc chờ gửi. Việc máy chủ đã từ
 * chối không áp — màn cho thấy điều máy chủ biết.
 */
export function overlaid(dto: CurrentStopDto, items: readonly OutboxItem[]): { readonly dto: CurrentStopDto; readonly queued: ReadonlySet<number> } {
  const queued = new Set<number>()
  let current = dto
  for (const { command, occurredAt } of pendingAt(items, String(dto.stopId))) {
    if ('packageId' in command) queued.add(command.packageId)
    current = applied(current, command, occurredAt)
  }
  return { dto: current, queued }
}

/** Điểm giao sau một việc, như máy chủ sẽ trả khi đã ghi việc đó. */
export function applied(dto: CurrentStopDto, command: StopCommand, occurredAt: string): CurrentStopDto {
  switch (command.kind) {
    case 'arrive':
      return { ...dto, actualArrival: dto.actualArrival || occurredAt }
    case 'unload':
      return withUnloaded(dto, command.packageId)
    case 'manual':
      return withPackage(dto, command.packageId, { unloaded: true, manualStatus: 'PENDING' })
    case 'issue':
      return withPackage(dto, command.packageId, { issueKind: command.issue.toUpperCase() })
    case 'proof':
    case 'complete':
      return dto
  }
}

function withPackage(dto: CurrentStopDto, packageId: number, change: Partial<StopPackageDto>): CurrentStopDto {
  return { ...dto, packages: (dto.packages ?? []).map((pkg) => (pkg.packageId === packageId ? { ...pkg, ...change } : pkg)) }
}

/** Điểm `stopRef` đã được tài xế hoàn tất trên máy, còn chờ gửi: điểm kế tiếp chỉ mở được khi máy chủ đã nhận. */
export function completing(items: readonly OutboxItem[], stopRef: string): boolean {
  return pendingAt(items, stopRef).some((item) => item.command.kind === 'complete')
}
