import { useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useState } from 'react'

import { useT } from '@/lib/i18n'

import { gpsSession, listenGpsSession, setGpsEnabled, type DeviceGpsPoint, type DeviceLocationState, type GpsSession } from './gps-session'

export type DeviceLocationControls = {
  readonly enabled: boolean
  readonly state: DeviceLocationState
  /** Máy vẫn gửi vị trí khi khoá màn hình hay chuyển ứng dụng; `false` thì chỉ gửi khi mở app. */
  readonly background: boolean
  readonly toggle: (next: boolean) => void
  readonly latest: DeviceGpsPoint | null
}

const snapshot = ({ enabled, state, latest, background }: GpsSession) => ({ enabled, state, latest, background })

/**
 * "Dùng GPS thật" của tài xế (như `useDeviceLocation` của web, dùng `expo-location`). Bật: kiểm định vị của máy, xin quyền vị trí khi dùng
 * app, báo nguồn dữ liệu (kho mẫu cho đồng hồ mô phỏng chạy theo giờ thật), theo dõi vị trí, gửi điểm đầu tiên ngay rồi vị trí mới nhất mỗi
 * 30 giây; mất mạng hay máy chủ lỗi tạm thời thì giữ bật và thử lại giãn dần (`gpsRetryDelayMs`). Khoá màn hình hay chuyển ứng dụng vẫn gửi
 * khi máy theo dõi nền được (`background-location.ts`); đóng hẳn app là dừng. Tài xế tắt, chưa được cấp quyền, định vị tắt, mất tín hiệu
 * hoặc nguồn từ chối điểm vị trí: thôi theo dõi, báo nguồn, kèm lý do để màn nói ra. Mọi màn cùng một chuyến (điểm giao và chi tiết) dùng
 * chung một phiên — không POST hai lần. Rời hết màn chuyến thì dừng. `latest` là điểm vừa đọc (bản đồ, chỉ đường); gửi lên máy chủ vẫn chỉ
 * mỗi 30 giây.
 */
export function useDeviceLocation(tripId: string): DeviceLocationControls {
  const client = useQueryClient()
  const t = useT()
  const title = t('driver.gps.notice.title')
  const body = t('driver.gps.notice.body')
  const [snap, setSnap] = useState(() => snapshot(gpsSession(tripId)))

  useEffect(() => {
    const session = gpsSession(tripId)
    return listenGpsSession(session, () => setSnap(snapshot(session)))
  }, [tripId])

  useEffect(() => {
    const session = gpsSession(tripId)
    session.client = client
    session.notice = { title, body }
  }, [tripId, client, title, body])

  const toggle = useCallback((next: boolean) => setGpsEnabled(gpsSession(tripId), next), [tripId])

  return { ...snap, toggle }
}

/**
 * Chuyến đang giao: bật GPS ngay để giám sát thấy xe — không chờ tài xế bấm công tắc. Đã tắt tay, bị từ chối quyền, hoặc định vị máy tắt
 * thì không tự bật lại.
 */
export function useStartGpsWhenDelivering(active: boolean, allowed: boolean, gps: DeviceLocationControls) {
  const { enabled, state, toggle } = gps
  // Lý do tắt chỉ có ở trạng thái `off`: tách ra ngoài effect, vì mảng phụ thuộc không được thu hẹp kiểu theo `status`
  const offReason = state.status === 'off' ? state.reason : undefined
  useEffect(() => {
    if (!active || !allowed || enabled) return
    if (state.status !== 'off') return
    if (offReason !== undefined) return
    toggle(true)
  }, [active, allowed, enabled, state.status, offReason, toggle])
}
