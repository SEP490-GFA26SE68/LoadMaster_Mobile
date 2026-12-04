import { accountLockOf } from '@/features/auth/account-lock'
import { isMobileRole, type Role, type User } from '@/types/user'

import { assistantCapabilities } from './assistant-api'

/**
 * Người này có nút trợ lý AI không — cùng điều kiện với `appAssistantShown` của bản web, thu về bốn vai trò đăng nhập được app:
 * - nguồn `assistant` là máy chủ (đăng nhập bằng Keycloak); kho mẫu không có trợ lý nên không có nút;
 * - tài khoản không bị gắn cờ và công ty còn gói hiệu lực (`accountLockOf`): máy chủ từ chối trợ lý với họ như mọi API nghiệp vụ;
 * - vai trò đăng nhập được app (`isMobileRole`): tài xế, nhân viên kho, quản lý công ty, điều phối viên.
 */
export function assistantShown(user: User | null): boolean {
  if (user === null || !assistantCapabilities().available) return false
  if (accountLockOf(user) !== null) return false
  return isMobileRole(user.role)
}

/** Vai trò có bản tin "Tóm tắt hôm nay" — máy chủ chỉ lập cho điều phối viên và quản lý công ty, như bản web. */
const BRIEFING_ROLES: readonly Role[] = ['dispatcher', 'companyManager']

export function briefingAvailable(role: Role): boolean {
  return BRIEFING_ROLES.includes(role)
}
