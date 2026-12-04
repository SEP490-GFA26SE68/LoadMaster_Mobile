import type { DeadlineStatus } from '@/domain/routing'
import type { OfficeNotification } from '@/features/monitoring/monitoring-model'
import { DELIVERY_ISSUE_KINDS, EXCEPTION_ESCALATIONS, MANUAL_CONFIRM_REASONS, PACKAGE_FLAGS, TRIP_EXCEPTION_TYPES, VERIFY_CONTEXTS } from '@/lib/mock-db'
import { isoFromBackend } from '@/lib/office-backend'

import { details, numberOf, textOf, type Scalars, type ServerNotification } from './server-notifications'

/*
 * Dòng nhật ký máy chủ → thông báo của điều phối viên và quản lý công ty. Máy chủ chọn dòng theo vai trò (quản lý: chuyến hoàn thành, chuyến
 * huỷ, sự cố giao, sự cố chuyển lên mình, kiện bị bỏ khỏi chuyến vì thiếu hoặc hỏng, yêu cầu hỗ trợ của mình); đây chỉ đổi mã hành động và
 * tham số sang mã của app để `office-rows.ts` dịch. Loại việc app chưa có câu và mã lạ bị bỏ — không hiện mã thô.
 */

type Params = Readonly<Record<string, string | number>>
type Value = Scalars[string] | undefined
type Entry = Pick<OfficeNotification, 'action' | 'params'>

const DEADLINE_STATUSES: readonly DeadlineStatus[] = ['OK', 'AT_RISK', 'MISSED']

/** Mã nằm trong danh sách app có nhãn; máy chủ viết hoa, app có nhóm viết thường. */
function codeOf(values: readonly string[], value: Value): string | undefined {
  const text = textOf(value)
  return text === undefined ? undefined : values.find((code) => code.toUpperCase() === text.toUpperCase())
}

/** Mốc giờ đọc được thành ISO; không đọc được thì bỏ dòng đó của thông báo, không làm hỏng cả chuông. */
function isoOf(value: Value): string | undefined {
  const text = textOf(value)
  if (text === undefined) return undefined
  try {
    return isoFromBackend(text)
  } catch {
    return undefined
  }
}

/** Số lớn hơn 0: "0 kiện chỉnh tay" hay "0 kiện hoàn trả" không phải điều cần đọc. */
function countOf(value: Value): number | undefined {
  const count = numberOf(value)
  return count !== undefined && count > 0 ? count : undefined
}

/** Bước của xác nhận tay: máy chủ chỉ ghi `step` ở kho; vắng là lúc dỡ ở điểm giao. */
function verifyContextOf(step: Value): string | undefined {
  return step === undefined ? 'UNLOADING' : codeOf(VERIFY_CONTEXTS, step)
}

function entryOf(actionType: string, after: Scalars): Entry | null {
  const entry = (action: Entry['action'], params: Readonly<Record<string, string | number | undefined>> = {}): Entry => ({ action, params: details(params) })
  switch (actionType) {
    case 'PLAN_APPROVED':
      return entry('revision.approved', { edits: countOf(after.movedCount) })
    case 'LOADING_COMPLETED':
      return entry('loading.completed')
    case 'STAGING_SHORTAGE_REPORTED':
      return entry('loading.shortageReported')
    case 'STAGING_SHORTAGE_RESOLVED':
      return after.decision === 'DROP' ? entry('loading.shortageDropped') : null
    case 'LOADING_DAMAGE_REPORTED':
      return entry('loading.damaged', { supporting: countOf(after.restingCount) })
    case 'PACKAGE_FOUND':
      return entry('package.found', { flag: codeOf(PACKAGE_FLAGS, after.flag) })
    case 'DELIVERY_ISSUE_REPORTED':
      return entry('delivery.issue', { kind: codeOf(DELIVERY_ISSUE_KINDS, after.kind) })
    case 'DELIVERY_ETA_RISK':
      return entry('delivery.etaRisk', {
        stopNumber: numberOf(after.stopNumber),
        deadlineStatus: codeOf(DEADLINE_STATUSES, after.deadlineStatus),
        eta: isoOf(after.eta),
        deadline: isoOf(after.deadline),
      })
    case 'TRIP_COMPLETED':
      return entry('delivery.completed')
    case 'TRIP_CANCELLED':
      return entry('trip.cancelled', { reason: textOf(after.reason), loaded: countOf(after.loadedPackages), returned: countOf(after.returned) })
    case 'MANUAL_CONFIRM_REQUESTED':
      return entry('manualConfirm.requested', { verifyContext: verifyContextOf(after.step), manualReason: codeOf(MANUAL_CONFIRM_REASONS, after.reason) })
    case 'TRIP_EXCEPTION_REPORTED':
      return entry('exception.reported', {
        exceptionType: codeOf(TRIP_EXCEPTION_TYPES, after.type),
        delayMinutes: numberOf(after.delayMinutes),
        stopNumber: numberOf(after.stopNumber),
      })
    case 'TRIP_EXCEPTION_ESCALATED':
      return entry('exception.escalated', { escalation: codeOf(EXCEPTION_ESCALATIONS, after.reason) })
    case 'DEADLINE_RENEGOTIATED':
      return entry('exception.deadlineRenegotiated', { deadline: isoOf(after.newDeadline), note: textOf(after.contactNote) })
    case 'SUPPORT_TICKET_UPDATED':
      return entry(after.replied === true ? 'ticket.replied' : 'ticket.statusChanged')
    default:
      return null
  }
}

/** Đối tượng theo mã người dùng đọc được; không có mã đó thì bỏ cả dòng — mã số của máy chủ không nói gì với người đọc. */
function targetOf(item: ServerNotification): OfficeNotification['target'] | null {
  const target = (type: string, id: string | null | undefined) => (id === null || id === undefined ? null : { type, id, label: undefined })
  switch (item.actionType) {
    case 'SUPPORT_TICKET_UPDATED':
      return target('ticket', textOf(item.after.ticketCode))
    case 'PACKAGE_FOUND':
      return target('package', textOf(item.after.packageCode))
    default:
      return target('trip', item.tripCode)
  }
}

/** Thông báo của điều phối viên và quản lý công ty từ dòng nhật ký máy chủ, giữ thứ tự (mới nhất trước) và "đã đọc" của máy chủ. */
export function officeNotificationsOf(items: readonly ServerNotification[]): OfficeNotification[] {
  return items.flatMap((item): OfficeNotification[] => {
    const entry = entryOf(item.actionType, item.after)
    const target = entry === null ? null : targetOf(item)
    if (entry === null || target === null) return []
    const params: Params = entry.params
    return [{ id: item.id, at: item.at, action: entry.action, actorId: item.actorId, actorName: item.actorName, target, params, names: {}, read: item.read }]
  })
}
