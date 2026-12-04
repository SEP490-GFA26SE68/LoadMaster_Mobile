import { useRouter } from 'expo-router'
import { ArrowLeft } from 'lucide-react-native'
import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { FlatList, StyleSheet, View } from 'react-native'

import { AppText } from '@/components/AppText'
import { Banner } from '@/components/Banner'
import { Button } from '@/components/Button'
import { IconButton } from '@/components/IconButton'
import { Screen } from '@/components/Screen'
import { LoadingState } from '@/components/StateView'
import { isApiError } from '@/data/http'
import { dataErrorMessage, useLocale, useT } from '@/lib/i18n'
import { useTheme } from '@/theme/theme'
import { space } from '@/theme/tokens'

import { PLAN_REFRESH_LIMIT_MS, useServerPlan } from '../server/useServerWarehouseQueries'
import { WAREHOUSE_LIST } from '../session-routes'
import type { ServerLoadingSession, ServerPlacement } from '../warehouse-server-model'
import type { Warehouse3DFailure } from './embed-bridge'
import { serverPreviewCommand } from './hold-commands'
import { PlanPackageInfo } from './PlanPackageInfo'
import { planOutcome, PlanPackageRow } from './PlanPackageList'
import { planIdentity } from './plan-identity'
import { Warehouse3D } from './Warehouse3D'

/**
 * Màn xem phương án đã duyệt của một chuyến (chỉ đọc, như `/kho?chuyen=…&xem=3d` của web): khung 3D cao cố định ở trên — ngoài vùng cuộn,
 * để kéo xoay khung không cuộn danh sách —, danh sách kiện cuộn bên dưới. Chạm một dòng hay một kiện trên khung là chọn kiện đó; thẻ của kiện
 * đang chọn đứng đầu danh sách. Không nút ghi, không ô gõ mã: xem không bao giờ là đối chiếu.
 *
 * Phương án đọc lại mỗi 10 giây trong 20 phút đầu (`useServerPlan`). Lần đọc sau khác hình học (`planIdentity`: điều phối viên duyệt lại, phiên
 * khác) thì bỏ kiện đang chọn và nói vì sao; chỉ tiến độ đổi thì giữ. Đọc lỗi — phương án lỗi thời hay lỗi khác — thì không vẽ bản cũ đang
 * giữ (như web): chỉ còn lý do và nút làm mới.
 */
export function ServerPlan3DScreen({ tripId }: { tripId: string }) {
  const t = useT()
  const query = useServerPlan(tripId)
  const plan = query.data
  const stopped = usePollingStopped()
  const back = <BackButton />

  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [changed, setChanged] = useState(false)
  const identity = plan === undefined ? null : planIdentity(plan)
  const [seen, setSeen] = useState(identity)
  if (identity !== null && identity !== seen) {
    // Chỉnh state ngay trong lúc vẽ (không đợi effect): khung 3D không bao giờ nhận lệnh chọn một kiện của phương án cũ
    setSeen(identity)
    if (seen !== null) {
      setSelectedId(null)
      setChanged(true)
    }
  }

  const refresh = (
    <Button variant="secondary" onPress={() => void query.refetch()}>
      {t('serverWarehouse.guide.refresh')}
    </Button>
  )

  if (query.isPending) {
    return (
      <Screen title={t('warehouse3d.plan.title')} leading={back}>
        <LoadingState label={t('warehouse.loading')} />
      </Screen>
    )
  }
  if (query.isError) {
    const stale = isApiError(query.error) && query.error.code === 'PLAN_STALE'
    return (
      <Screen title={t('warehouse3d.plan.title')} leading={back} scroll>
        <Banner tone={stale ? 'warning' : 'danger'}>{stale ? t('warehouse3d.plan.stale') : dataErrorMessage(query.error, t)}</Banner>
        {refresh}
      </Screen>
    )
  }

  return (
    <PlanView
      session={query.data}
      selectedId={selectedId}
      onSelect={setSelectedId}
      changed={changed}
      onDismissChanged={() => setChanged(false)}
      stopped={stopped}
      leading={back}
      refresh={refresh}
    />
  )
}

type PlanViewProps = {
  session: ServerLoadingSession
  selectedId: string | null
  onSelect: (id: string | null) => void
  changed: boolean
  onDismissChanged: () => void
  stopped: boolean
  leading: ReactNode
  refresh: ReactNode
}

function PlanView({ session, selectedId, onSelect, changed, onDismissChanged, stopped, leading, refresh }: PlanViewProps) {
  const { colors } = useTheme()
  const t = useT()
  const { locale } = useLocale()
  const listRef = useRef<FlatList<ServerPlacement>>(null)
  const [failure, setFailure] = useState<Warehouse3DFailure | null>(null)
  const command = useMemo(() => serverPreviewCommand(session, selectedId, locale), [session, selectedId, locale])
  const selected = selectedId === null ? undefined : session.placements.find((placement) => placement.id === selectedId)

  const handleRowPress = useCallback((id: string) => onSelect(id), [onSelect])
  const handleSceneSelect = useCallback(
    (id: string | null) => {
      // Tin của trang là dữ liệu từ ngoài app: mã không thuộc phương án (trang còn giữ phương án cũ) thì bỏ, giữ kiện đang chọn
      if (id !== null && !session.placements.some((placement) => placement.id === id)) return
      onSelect(id)
      // Thẻ của kiện vừa chạm nằm đầu danh sách: đưa nó vào tầm mắt
      if (id !== null) listRef.current?.scrollToOffset({ offset: 0, animated: true })
    },
    [onSelect, session],
  )

  const header = (
    <View style={styles.header}>
      {changed ? (
        <Banner tone="info" onDismiss={onDismissChanged}>
          {t('serverWarehouse.guide.planChanged')}
        </Banner>
      ) : null}
      {stopped ? <Banner tone="info">{t('warehouse3d.plan.pollingStopped')}</Banner> : null}
      {selected === undefined ? null : (
        <>
          <PlanPackageInfo placement={selected} outcome={planOutcome(session, selected.id)} />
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
  )

  return (
    <Screen
      title={t('warehouse3d.plan.title')}
      leading={leading}
      below={
        <AppText color={colors.skyText2} numberOfLines={1}>
          {[session.code, session.vehicle].filter(Boolean).join(' · ')}
        </AppText>
      }>
      {failure === null ? (
        <Warehouse3D command={command} onSelect={handleSceneSelect} onUnavailable={setFailure} />
      ) : (
        <View style={styles.unavailable}>
          <Banner tone="warning">{t('warehouse3d.plan.unavailable')}</Banner>
        </View>
      )}
      <FlatList
        ref={listRef}
        data={session.placements}
        keyExtractor={(placement) => placement.id}
        ListHeaderComponent={header}
        renderItem={({ item }) => (
          <PlanPackageRow placement={item} outcome={planOutcome(session, item.id)} selected={item.id === selectedId} onPress={handleRowPress} />
        )}
        contentContainerStyle={styles.list}
      />
    </Screen>
  )
}

/** Lối thoát của màn: về màn đã mở nó (thẻ chuyến, bước xếp); mở thẳng bằng liên kết thì về danh sách chuyến của kho. */
function BackButton() {
  const t = useT()
  const router = useRouter()
  return (
    <IconButton
      icon={ArrowLeft}
      tone="sky"
      label={t('common.back')}
      onPress={() => (router.canGoBack() ? router.back() : router.replace(WAREHOUSE_LIST))}
    />
  )
}

/** Hết 20 phút kể từ lúc mở màn thì `useServerPlan` thôi tự đọc lại: màn nói ra để người xếp biết bấm làm mới. */
function usePollingStopped(): boolean {
  const [stopped, setStopped] = useState(false)
  useEffect(() => {
    const timer = setTimeout(() => setStopped(true), PLAN_REFRESH_LIMIT_MS)
    return () => clearTimeout(timer)
  }, [])
  return stopped
}

const styles = StyleSheet.create({
  header: { gap: space[3], paddingHorizontal: space[4], paddingTop: space[4], paddingBottom: space[3] },
  unavailable: { padding: space[4] },
  list: { paddingBottom: space[8] },
})
