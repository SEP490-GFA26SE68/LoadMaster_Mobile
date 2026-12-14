import { getMockDb } from '@/data/mock-db'
import { driverNotice, driverNoticeEvent, notificationWindowStart, operationHrefs, selectNotifications } from '@/features/notifications/notifications'
import { vnDate, type AuditEvent } from '@/lib/mock-db'

import type { DriverNotification, DriverNotificationKind } from './driver-model'
import { signedIn } from './driver-mock-trips'

/** Câu của thông báo: việc của chuyến mình (`driverNotice`), xác nhận tay của mình bị từ chối, trả lời yêu cầu hỗ trợ. */
function notificationKind(event: AuditEvent, driverId: string): DriverNotificationKind | null {
  if (event.action === 'manualConfirm.rejected') return 'manualRejected'
  if (event.action === 'ticket.replied') return 'ticketReplied'
  return driverNotice(event, driverId)
}

/** Chỉ tham số câu cần: mã kiện và lý do của xác nhận tay bị từ chối; chi tiết riêng của từng câu về chuyến (`driverNoticeEvent`). */
function detailsOf(event: AuditEvent, kind: DriverNotificationKind): Readonly<Record<string, string | number>> {
  if (kind === 'ticketReplied' || kind === 'ticketUpdated') return {}
  if (kind === 'manualRejected' || kind === 'claimRejected') {
    const { packageInstanceId, reason } = event.params
    return { ...(packageInstanceId === undefined ? {} : { packageInstanceId }), ...(reason === undefined ? {} : { reason }) }
  }
  return driverNoticeEvent(event, kind).params
}

export async function fetchNotifications(): Promise<DriverNotification[]> {
  const db = getMockDb()
  const viewer = signedIn(db)
  const now = new Date()
  const [events, names] = await Promise.all([db.listEvents({ from: vnDate(notificationWindowStart(now)) }), db.listAuditNames()])
  const me = { id: viewer.id, role: viewer.role }
  const selected = selectNotifications(events, me, now)
  const hrefs = operationHrefs(selected, me)
  const tripNames = new Map(names.trips.map((trip) => [trip.id, trip.name]))
  return selected.flatMap((event, index): DriverNotification[] => {
    const kind = notificationKind(event, viewer.id)
    if (kind === null) return []
    const isTrip = event.target.type === 'trip'
    return [{
      id: event.id,
      at: event.at,
      kind,
      target: { id: event.target.id, label: isTrip ? tripNames.get(event.target.id) : undefined },
      tripId: isTrip && hrefs[index] !== null ? event.target.id : undefined,
      details: detailsOf(event, kind),
    }]
  })
}
