import type { Href } from 'expo-router'

import { hasTab, type WorkTab } from '@/features/auth/landing'
import { tripDetailPath } from '@/features/trips/trip-routes'
import type { Role } from '@/types/user'

import type { AssistantLink } from './assistant-model'

/** Liên kết trợ lý gợi ý, đã đổi sang màn của app. */
export type AppLink = { readonly label: string; readonly href: Href }

/** Tối đa ba nút dưới mỗi câu trả lời, như bản web. */
const MAX_LINKS = 3

/** Phiếu lương của chính người đang hỏi: mỗi vai trò một tab. */
const PAYSLIP_TAB: Readonly<Partial<Record<Role, WorkTab>>> = {
  driver: 'payroll',
  warehouse: 'warehouse-payroll',
  dispatcher: 'dispatcher-payroll',
}

/**
 * Route của bản web (đường dẫn máy chủ gợi ý) → tab của app cho vai trò này. Route nào app không có màn tương ứng (bảng giá, yêu cầu giao,
 * kho kiện…) thì không có ở đây: liên kết đó bị bỏ, không bao giờ mở trình duyệt sang bản web.
 */
const WEB_TO_TAB: Readonly<Record<string, (role: Role) => WorkTab | null>> = {
  '/tai-xe': () => 'trips',
  '/kho': () => 'warehouse',
  '/tra-cuu-kien': () => 'lookup',
  '/phieu-luong': (role) => PAYSLIP_TAB[role] ?? null,
  '/tong-quan': () => 'overview',
  '/chuyen': () => 'trip-list',
  '/giam-sat': () => 'monitoring',
  '/bang-luong': () => 'company-payroll',
}

/** Chi tiết một chuyến; trang con của chuyến (phương án, so sánh, báo cáo) app không có. */
const TRIP_PATH = /^\/chuyen\/([A-Za-z0-9_-]+)$/

function appHrefOf(to: string, role: Role): Href | null {
  // Bỏ truy vấn và neo của route web; chỉ nhận đường dẫn trong ứng dụng (`/…`, không `//máy-khác`)
  const path = to.split(/[?#]/)[0]?.replace(/\/+$/, '') ?? ''
  if (!/^\/(?!\/)[^\s\\]*$/.test(path)) return null
  // Hồ sơ cá nhân của bản web: mọi vai trò đều có
  if (path === '/ho-so') return '/profile'
  const tripId = TRIP_PATH.exec(path)?.[1]
  if (tripId !== undefined) return hasTab(role, 'trip-list') ? tripDetailPath(tripId) : null
  const tab = WEB_TO_TAB[path]?.(role) ?? null
  return tab !== null && hasTab(role, tab) ? `/${tab}` : null
}

/** Liên kết của câu trả lời mà app mở được, theo thứ tự máy chủ gửi, không trùng màn, tối đa ba. */
export function appLinksOf(links: readonly AssistantLink[], role: Role): AppLink[] {
  const seen = new Set<string>()
  const result: AppLink[] = []
  for (const link of links) {
    const label = link.label.trim()
    const href = appHrefOf(link.to.trim(), role)
    const key = JSON.stringify(href)
    if (label === '' || href === null || seen.has(key)) continue
    seen.add(key)
    result.push({ label, href })
    if (result.length === MAX_LINKS) break
  }
  return result
}
