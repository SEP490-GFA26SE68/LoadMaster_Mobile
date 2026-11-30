import { useRouter } from 'expo-router'

import { PACKAGE_TYPES } from '../package-routes'

/** Về màn trước; không có màn trước (mở bằng liên kết) thì về danh mục loại kiện. */
export function useBackToPackageTypes() {
  const router = useRouter()
  return () => (router.canGoBack() ? router.back() : router.replace(PACKAGE_TYPES))
}
