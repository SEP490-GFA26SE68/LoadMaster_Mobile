import { useRouter } from 'expo-router'

import { useAuth } from '@/features/auth/AuthProvider'
import { hasTab } from '@/features/auth/landing'

import { PACKAGE_LIST } from './package-routes'

/** Về màn trước; không có màn trước (mở bằng liên kết) thì về Kho kiện: tab của nhân viên kho, màn chồng của quản lý công ty. */
export function useBackToPackages() {
  const router = useRouter()
  const { user } = useAuth()
  return () => (router.canGoBack() ? router.back() : router.replace(hasTab(user?.role, 'packages') ? '/packages' : PACKAGE_LIST))
}
