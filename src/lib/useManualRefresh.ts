import { useState } from 'react'

/**
 * Kéo xuống để đọc lại; vòng quay chỉ cho lần kéo của người dùng — lần làm mới ngầm (mở lại màn, có mạng lại) không làm nó hiện lên.
 */
export function useManualRefresh(refetch: () => Promise<unknown>): { readonly refreshing: boolean; readonly onRefresh: () => void } {
  const [refreshing, setRefreshing] = useState(false)
  return {
    refreshing,
    onRefresh: () => {
      setRefreshing(true)
      void refetch().finally(() => setRefreshing(false))
    },
  }
}
