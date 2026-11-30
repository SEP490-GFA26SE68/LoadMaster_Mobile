import { useRouter } from 'expo-router'

import { PACKAGE_LIST } from './package-routes'

/** Về màn trước; không có màn trước (mở bằng liên kết) thì về Kho kiện. */
export function useBackToPackages() {
  const router = useRouter()
  return () => (router.canGoBack() ? router.back() : router.replace(PACKAGE_LIST))
}
