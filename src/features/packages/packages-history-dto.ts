import { DELIVERY_ISSUE_KINDS, MANUAL_CONFIRM_REASONS, PACKAGE_FLAGS, SHORTAGE_DECISIONS, VERIFY_CONTEXTS } from '@/lib/mock-db'
import { isoFromBackend, pick } from '@/lib/office-backend'

import { DAMAGE_OUTCOMES, HISTORY_ACTIONS, type HistoryAction, type HistoryDetail, type PackageHistoryLine } from './packages-model'

/*
 * Nhật ký của máy chủ về một kiện (`AuditLogResponse` của `GET /api/packages/{id}/history`) → dòng lịch sử của màn. Chỉ giữ tham số app có
 * nhãn; loại việc và mã lạ không hiện ra chữ thô.
 */

export type PackageAuditDto = {
  readonly id: number
  readonly actionType?: string | null
  readonly userName?: string | null
  readonly newValues?: Readonly<Record<string, unknown>> | null
  readonly createdAt: string
}

const textOf = (value: unknown): string | undefined => (typeof value === 'string' && value.trim() !== '' ? value.trim() : undefined)

/** Mã nằm trong danh sách app có nhãn; máy chủ viết hoa, app có nhóm viết thường. */
function codeOf<T extends string>(values: readonly T[], value: unknown): T | undefined {
  const text = textOf(value)?.toUpperCase()
  return text === undefined ? undefined : values.find((code) => code.toUpperCase() === text)
}

function detail<K extends HistoryDetail['kind']>(kind: K, value: Extract<HistoryDetail, { kind: K }>['value'] | undefined): readonly HistoryDetail[] {
  return value === undefined ? [] : [{ kind, value } as HistoryDetail]
}

function detailsOf(action: HistoryAction | undefined, values: Readonly<Record<string, unknown>>): readonly HistoryDetail[] {
  switch (action) {
    case 'STAGING_SHORTAGE_RESOLVED':
      return detail('decision', codeOf(SHORTAGE_DECISIONS, values.decision))
    case 'LOADING_DAMAGE_REPORTED':
      return detail('outcome', codeOf(DAMAGE_OUTCOMES, values.outcome))
    case 'DELIVERY_ISSUE_REPORTED':
      return detail('issue', codeOf(DELIVERY_ISSUE_KINDS, values.kind))
    case 'MANUAL_CONFIRM_REQUESTED':
      // Máy chủ chỉ ghi `step` ở kho; vắng là lúc dỡ ở điểm giao
      return [
        ...detail('step', values.step === undefined ? 'UNLOADING' : codeOf(VERIFY_CONTEXTS, values.step)),
        ...detail('manualReason', codeOf(MANUAL_CONFIRM_REASONS, values.reason)),
      ]
    case 'MANUAL_CONFIRM_REJECTED':
      return detail('reason', textOf(values.reason))
    case 'PACKAGE_FOUND':
    case 'PACKAGE_FLAG_CLEARED':
      return detail('flag', codeOf(PACKAGE_FLAGS, values.flag))
    default:
      return []
  }
}

export function packageHistoryLineOf(dto: PackageAuditDto): PackageHistoryLine {
  const action = pick(HISTORY_ACTIONS, dto.actionType)
  return {
    id: String(dto.id),
    at: isoFromBackend(dto.createdAt),
    actorName: textOf(dto.userName) ?? null,
    kind: 'action',
    action: action ?? null,
    details: detailsOf(action, dto.newValues ?? {}),
  }
}
