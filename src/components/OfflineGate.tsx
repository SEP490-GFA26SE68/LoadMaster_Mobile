import { createContext, use, type ReactNode } from 'react'
import { StyleSheet, View } from 'react-native'
import { WifiOff } from 'lucide-react-native'

import type { Feature } from '@/data/config'
import { useOfflineFor } from '@/data/network'
import { useT } from '@/lib/i18n'
import { CONTENT_MAX_WIDTH, space } from '@/theme/tokens'

import { Banner } from './Banner'

type Offline = { readonly offline: boolean; readonly queue: boolean; readonly notice: ReactNode }

const OfflineContext = createContext<Offline>({ offline: false, queue: false, notice: null })

type OfflineGateProps = {
  feature: Feature
  /** Màn có hàng chờ ghi trên máy: nút `write="queued"` vẫn bấm được khi mất mạng. */
  queue?: boolean
  /** Dải của màn về hàng chờ, nằm dưới dải "Mất kết nối"; còn mạng vẫn vẽ. */
  notice?: ReactNode
  children: ReactNode
}

/**
 * Bọc các màn làm việc của một feature đọc ghi backend (tài xế, kho, tra cứu kiện): máy mất mạng thì `Screen` hiện dải "Mất kết nối" dưới
 * dải trời và mọi `Button write` trong màn (kể cả trong tờ trượt) mờ kèm lý do — có mạng lại thì người dùng bấm lại. Riêng điểm giao của
 * tài xế có hàng chờ ghi (`queue`, `DriverOfflineGate`): nút `write="queued"` ghi lên máy rồi tự gửi sau.
 * Feature chạy trên kho mẫu thì không chặn gì — kho nằm ngay trong máy.
 */
export function OfflineGate({ feature, queue = false, notice = null, children }: OfflineGateProps) {
  const offline = useOfflineFor(feature)
  return <OfflineContext value={{ offline, queue, notice }}>{children}</OfflineContext>
}

/** Màn đang trong `OfflineGate` và máy mất mạng: lệnh ghi không đi được. `queued`: lệnh này vào được hàng chờ của máy. */
export function useWritesBlocked(queued = false): boolean {
  const { offline, queue } = use(OfflineContext)
  return offline && !(queued && queue)
}

/** Dải "Mất kết nối" và dải hàng chờ của `Screen`; không vẽ gì khi màn không nằm trong `OfflineGate`. */
export function OfflineStrip() {
  const t = useT()
  const { offline, queue, notice } = use(OfflineContext)
  return (
    <>
      {offline ? (
        <View style={styles.strip}>
          <Banner tone="warning" icon={WifiOff}>
            {t(queue ? 'common.offline.queueBanner' : 'common.offline.banner')}
          </Banner>
        </View>
      ) : null}
      {notice}
    </>
  )
}

const styles = StyleSheet.create({
  strip: { width: '100%', maxWidth: CONTENT_MAX_WIDTH, alignSelf: 'center', paddingHorizontal: space[4], paddingTop: space[3] },
})
