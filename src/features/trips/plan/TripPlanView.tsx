import { type ReactNode, useCallback, useMemo, useRef, useState } from 'react'
import { FlatList, StyleSheet, View } from 'react-native'

import { AppText } from '@/components/AppText'
import { Banner } from '@/components/Banner'
import { Button } from '@/components/Button'
import type { Warehouse3DFailure } from '@/features/warehouse/viewer3d/embed-bridge'
import { serverPreviewCommand } from '@/features/warehouse/viewer3d/hold-commands'
import { PlanPackageInfo } from '@/features/warehouse/viewer3d/PlanPackageInfo'
import { PlanPackageRow } from '@/features/warehouse/viewer3d/PlanPackageList'
import { Warehouse3D } from '@/features/warehouse/viewer3d/Warehouse3D'
import type { ServerPlacement } from '@/features/warehouse/warehouse-server-model'
import { useLocale, useT } from '@/lib/i18n'
import { space } from '@/theme/tokens'

import type { ApprovedTripPlan } from './trip-plan-model'

type TripPlanViewProps = {
  plan: ApprovedTripPlan
  selectedId: string | null
  onSelect: (id: string | null) => void
  /** Dải thông báo đầu danh sách. */
  notices: ReactNode
  refresh: ReactNode
}

/**
 * Khung 3D cao cố định ở trên (ngoài vùng cuộn, để kéo xoay khung không cuộn danh sách), danh sách kiện theo thứ tự xếp ở dưới. Chạm một dòng
 * hay một kiện trên khung là chọn kiện đó. Không dựng được khung thì còn danh sách kèm lý do.
 */
export function TripPlanView({ plan, selectedId, onSelect, notices, refresh }: TripPlanViewProps) {
  const t = useT()
  const listRef = useRef<FlatList<ServerPlacement>>(null)
  const [failure, setFailure] = useState<Warehouse3DFailure | null>(null)
  const { placements, session } = plan
  const selected = selectedId === null ? undefined : placements.find((placement) => placement.id === selectedId)

  const handleRowPress = useCallback((id: string) => onSelect(id), [onSelect])
  const handleSceneSelect = useCallback(
    (id: string | null) => {
      // Tin của trang là dữ liệu từ ngoài app: mã không thuộc phương án thì bỏ, giữ kiện đang chọn
      if (id !== null && !placements.some((placement) => placement.id === id)) return
      onSelect(id)
      // Thẻ của kiện vừa chạm nằm đầu danh sách: đưa nó vào tầm mắt
      if (id !== null) listRef.current?.scrollToOffset({ offset: 0, animated: true })
    },
    [onSelect, placements],
  )

  return (
    <>
      {session === null || failure !== null ? (
        <View style={styles.unavailable}>
          <Banner tone="warning">{t(session === null ? 'tripPlan.noVehicle' : 'warehouse3d.plan.unavailable')}</Banner>
        </View>
      ) : (
        <PlanScene session={session} selectedId={selectedId} onSelect={handleSceneSelect} onUnavailable={setFailure} />
      )}
      <FlatList
        ref={listRef}
        data={placements}
        keyExtractor={(placement) => placement.id}
        ListHeaderComponent={
          <View style={styles.header}>
            {notices}
            {selected === undefined ? null : (
              <>
                <PlanPackageInfo placement={selected} />
                <Button variant="secondary" onPress={() => onSelect(null)}>
                  {t('serverWarehouse.guide.allPackages')}
                </Button>
              </>
            )}
            {refresh}
            <AppText variant="heading" accessibilityRole="header">
              {t('warehouse3d.plan.listTitle')}
            </AppText>
          </View>
        }
        renderItem={({ item }) => <PlanPackageRow placement={item} selected={item.id === selectedId} onPress={handleRowPress} />}
        contentContainerStyle={styles.list}
      />
    </>
  )
}

type PlanSceneProps = {
  session: Readonly<Record<string, unknown>>
  selectedId: string | null
  onSelect: (id: string | null) => void
  onUnavailable: (failure: Warehouse3DFailure) => void
}

function PlanScene({ session, selectedId, onSelect, onUnavailable }: PlanSceneProps) {
  const { locale } = useLocale()
  const command = useMemo(() => serverPreviewCommand({ source: session }, selectedId, locale), [session, selectedId, locale])
  return <Warehouse3D command={command} onSelect={onSelect} onUnavailable={onUnavailable} />
}

const styles = StyleSheet.create({
  header: { gap: space[3], paddingHorizontal: space[4], paddingTop: space[4], paddingBottom: space[3] },
  unavailable: { padding: space[4] },
  list: { paddingBottom: space[8] },
})
