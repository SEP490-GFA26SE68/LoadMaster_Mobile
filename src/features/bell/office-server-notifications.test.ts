import { createFormatter } from '@/lib/format'
import { createTranslator } from '@/lib/i18n'

import { officeRow } from './office-rows'
import { officeNotificationsOf } from './office-server-notifications'
import type { ServerNotification } from './server-notifications'

/* Dòng nhật ký máy chủ → thông báo của điều phối viên và quản lý công ty (mẫu dữ liệu theo những gì máy chủ ghi vào nhật ký). */

const t = createTranslator('vi')
const format = createFormatter('vi-VN')

function server(actionType: string, after: ServerNotification['after'] = {}, extra: Partial<ServerNotification> = {}): ServerNotification {
  return {
    id: '7',
    at: '2026-10-16T02:30:00.000Z',
    actionType,
    tripId: '41',
    tripCode: 'TRIP-0041',
    actorId: '3',
    actorName: 'Lê Minh Anh',
    before: {},
    after,
    read: false,
    ...extra,
  }
}

const one = (...args: Parameters<typeof server>) => officeNotificationsOf([server(...args)])[0]

const NO_TRIP = { tripId: null, tripCode: null }

type Case = readonly [actionType: string, after: ServerNotification['after'], action: string, params: Readonly<Record<string, string | number>>]

const CASES: readonly Case[] = [
  ['PLAN_APPROVED', { approved: true, manuallyEdited: true, sourcePlanId: 81, movedCount: 3, pinnedCount: 1 }, 'revision.approved', { edits: 3 }],
  ['PLAN_APPROVED', { approved: true, movedCount: 0 }, 'revision.approved', {}],
  ['LOADING_COMPLETED', { tripId: 41, status: 'COMPLETED', driverId: 15 }, 'loading.completed', {}],
  ['STAGING_SHORTAGE_REPORTED', { packageId: 900, tripId: 41 }, 'loading.shortageReported', {}],
  ['STAGING_SHORTAGE_RESOLVED', { packageId: 900, decision: 'DROP', reportedBy: 8 }, 'loading.shortageDropped', {}],
  ['LOADING_DAMAGE_REPORTED', { packageId: 900, outcome: 'REPLANNED', restingCount: 2 }, 'loading.damaged', { supporting: 2 }],
  ['DELIVERY_ISSUE_REPORTED', { packageId: 900, stopId: 5, kind: 'REFUSED' }, 'delivery.issue', { kind: 'refused' }],
  ['TRIP_COMPLETED', { tripId: 41, status: 'DELIVERED' }, 'delivery.completed', {}],
  ['TRIP_CANCELLED', { reason: 'Khách hoãn', returned: 4, driverId: 15 }, 'trip.cancelled', { reason: 'Khách hoãn', returned: 4 }],
  ['TRIP_CANCELLED', { status: 'CANCELLED', loadedPackages: 12 }, 'trip.cancelled', { loaded: 12 }],
  [
    'MANUAL_CONFIRM_REQUESTED',
    { packageId: 900, reason: 'LABEL_DAMAGED', step: 'STAGING' },
    'manualConfirm.requested',
    { verifyContext: 'STAGING', manualReason: 'LABEL_DAMAGED' },
  ],
  [
    'MANUAL_CONFIRM_REQUESTED',
    { packageId: 900, reason: 'QR_UNREADABLE' },
    'manualConfirm.requested',
    { verifyContext: 'UNLOADING', manualReason: 'QR_UNREADABLE' },
  ],
  [
    'TRIP_EXCEPTION_REPORTED',
    { exceptionId: 7, type: 'TRAFFIC', delayMinutes: 25, stopNumber: 2 },
    'exception.reported',
    { exceptionType: 'TRAFFIC', delayMinutes: 25, stopNumber: 2 },
  ],
  ['TRIP_EXCEPTION_ESCALATED', { exceptionId: 7, reason: 'TIMEOUT' }, 'exception.escalated', { escalation: 'TIMEOUT' }],
]

test.each(CASES)('%s %j → %s', (actionType, after, action, params) => {
  expect(one(actionType, after)).toEqual({
    id: '7',
    at: '2026-10-16T02:30:00.000Z',
    action,
    actorId: '3',
    actorName: 'Lê Minh Anh',
    target: { type: 'trip', id: 'TRIP-0041', label: undefined },
    params,
    names: {},
    read: false,
  })
})

test('giờ máy chủ không múi giờ là giờ Việt Nam; giờ không đọc được thì bỏ; nguy cơ trễ hạn do hệ thống ghi', () => {
  const system = { actorId: null, actorName: null }
  const risk = one('DELIVERY_ETA_RISK', { stopId: 5, stopNumber: 2, deadlineStatus: 'MISSED', eta: '2026-10-16T10:30', deadline: '2026-10-16T10:00:00' }, system)
  expect(risk).toMatchObject({ action: 'delivery.etaRisk', actorId: null })
  expect(risk?.params).toEqual({ stopNumber: 2, deadlineStatus: 'MISSED', eta: '2026-10-16T03:30:00.000Z', deadline: '2026-10-16T03:00:00.000Z' })
  expect(one('DELIVERY_ETA_RISK', { stopNumber: 2, deadlineStatus: 'AT_RISK', eta: 'không phải giờ' })?.params).toEqual({
    stopNumber: 2,
    deadlineStatus: 'AT_RISK',
  })
  const renegotiated = { exceptionId: 7, requirementId: 11, oldDeadline: '2026-10-16T10:00', newDeadline: '2026-10-16T15:30', contactNote: 'Đã gọi khách' }
  expect(one('DEADLINE_RENEGOTIATED', renegotiated)?.params).toEqual({ deadline: '2026-10-16T08:30:00.000Z', note: 'Đã gọi khách' })
})

test('kiện tìm thấy lại không gắn chuyến: đối tượng là kiện; yêu cầu hỗ trợ nói theo trả lời hay đổi trạng thái', () => {
  expect(one('PACKAGE_FOUND', { packageId: 900, packageCode: 'BDT-0102', flag: 'NOT_FOUND' }, NO_TRIP)).toMatchObject({
    action: 'package.found',
    target: { type: 'package', id: 'BDT-0102' },
    params: { flag: 'NOT_FOUND' },
  })
  const replied = one('SUPPORT_TICKET_UPDATED', { ticketCode: 'TKT-007', replied: true, requestedBy: 4 }, NO_TRIP)
  expect(replied).toMatchObject({ action: 'ticket.replied', target: { type: 'ticket', id: 'TKT-007' }, params: {} })
  const moved = one('SUPPORT_TICKET_UPDATED', { ticketCode: 'TKT-007', status: 'RESOLVED', requestedBy: 4 }, NO_TRIP)
  expect(moved).toMatchObject({ action: 'ticket.statusChanged', target: { type: 'ticket', id: 'TKT-007' } })
})

test('việc app chưa có câu, quyết định tìm tiếp, mã lạ và đối tượng không rõ mã đều bỏ — không hiện mã thô', () => {
  expect(one('TRIP_UPDATED')).toBeUndefined()
  expect(one('STAGING_SHORTAGE_RESOLVED', { decision: 'KEEP_SEARCHING' })).toBeUndefined()
  expect(one('TRIP_COMPLETED', {}, NO_TRIP)).toBeUndefined()
  expect(one('PACKAGE_FOUND', {}, NO_TRIP)).toBeUndefined()
  expect(one('SUPPORT_TICKET_UPDATED', { replied: true }, NO_TRIP)).toBeUndefined()
  expect(one('DELIVERY_ISSUE_REPORTED', { kind: 'LA' })?.params).toEqual({})
  expect(one('TRIP_EXCEPTION_REPORTED', { type: 'LA', delayMinutes: 5 })?.params).toEqual({ delayMinutes: 5 })
  expect(one('TRIP_EXCEPTION_ESCALATED', { reason: 'LA' })?.params).toEqual({})
  expect(one('MANUAL_CONFIRM_REQUESTED', { reason: 'LA', step: 'LA' })?.params).toEqual({})
})

test('dòng của chuông: câu, người làm, tham số đã dịch, đã đọc theo máy chủ', () => {
  const [escalated, ticket] = officeNotificationsOf([
    server('TRIP_EXCEPTION_ESCALATED', { exceptionId: 7, reason: 'NO_ROUTE' }, { read: true }),
    server('SUPPORT_TICKET_UPDATED', { ticketCode: 'TKT-007', status: 'RESOLVED' }, NO_TRIP),
  ])
  expect(officeRow(escalated!, t, format, () => true)).toMatchObject({
    sentence: 'Chuyển sự cố cho quản lý',
    target: 'Chuyến TRIP-0041',
    details: ['Người làm: Lê Minh Anh', 'Lý do chuyển: Không có tuyến khả thi'],
    read: true,
    open: { hint: 'Mở giám sát chuyến TRIP-0041' },
  })
  expect(officeRow(ticket!, t, format, () => true)).toMatchObject({
    sentence: 'Bộ phận hỗ trợ đã cập nhật yêu cầu của bạn',
    target: 'Yêu cầu hỗ trợ TKT-007',
    open: { href: '/support' },
  })
})
