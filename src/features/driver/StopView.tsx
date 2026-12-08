import { useRouter } from 'expo-router'
import { ArrowLeft, FileText, ListOrdered, ScanLine, TriangleAlert } from 'lucide-react-native'
import { useState } from 'react'
import { View } from 'react-native'

import { AppText } from '@/components/AppText'
import { Button } from '@/components/Button'
import { IconButton } from '@/components/IconButton'
import { ListWindowStatus, useListWindow } from '@/components/ListPager'
import { Screen } from '@/components/Screen'
import { StopDot } from '@/components/StopDot'
import { PackageVerifySheet } from '@/components/verify/PackageVerifySheet'
import { NotificationBell } from '@/features/bell/NotificationBell'
import { ProofAction } from '@/features/proof/ProofAction'
import { useStopProof } from '@/features/proof/useProofQueries'
import { useT } from '@/lib/i18n'
import { stopColor } from '@/lib/stops'
import { createStyles, useTheme } from '@/theme/theme'
import { palette, radius, shadow, space } from '@/theme/tokens'

import type { StopItem, StopOutcome, StopScreen, TripHead } from './driver-model'
import { DriverNavigation } from './DriverNavigation'
import { GpsToggle } from './GpsToggle'
import { SavedAt } from './offline/SavedAt'
import { ReportIssueSheet } from './ReportIssueSheet'
import { StopContactCard } from './StopContactCard'
import { footerStep, StopFooter } from './StopFooter'
import { DeliveryItemRow } from './StopItemRows'
import { StopMoreActions } from './StopMoreActions'
import { StopNotices } from './StopNotices'
import { StopProgress } from './StopProgress'
import { driverTripDetailPath } from './trip-paths'
import { TripExceptionsBanner } from './TripExceptionHistorySheet'
import { useDeviceLocation, useStartGpsWhenDelivering } from './useDeviceLocation'
import { useDriverCapabilities, useTripExceptionsQuery } from './useDriverQueries'
import { useStopActions } from './useStopActions'
import { useUnloadStopVerify } from './useUnloadStopVerify'
import { useUnloadVerify } from './useUnloadVerify'

/** Một tờ mở theo lượt: `key` đổi mỗi lần mở để form trong tờ bắt đầu lại, giữ nguyên khi đóng để tờ mờ dần. */
type SheetTurn = { readonly open: boolean; readonly key: number }
/** Kiện vừa dỡ, vừa báo sự cố hay bị từ chối xác nhận tay: cửa sổ mở thêm tới kiện đó. */
const FOLLOW_ITEM = {
  keyOf: (item: StopItem) => item.id,
  stateOf: (item: StopItem) => `${item.unloaded}|${item.via ?? ''}|${item.issueKind ?? ''}|${item.rejectedReason ?? ''}`,
}

const CLOSED: SheetTurn = { open: false, key: 0 }
const opened = (turn: SheetTurn): SheetTurn => ({ open: true, key: turn.key + 1 })
const closed = (turn: SheetTurn): SheetTurn => ({ ...turn, open: false })

type StopViewProps = {
  trip: TripHead
  screen: StopScreen
  /** Mất mạng: màn là lần đọc lúc này (mốc ms). */
  savedAt?: number
  onCompleted: (outcome: StopOutcome) => void
}

/** Màn tài xế tại điểm giao (như `DeliveryStopView` của web) — điện thoại, một tay, ngoài trời. */
export function StopView({ trip, screen, savedAt, onCompleted }: StopViewProps) {
  const { colors } = useTheme()
  const styles = useStyles()
  const t = useT()
  const router = useRouter()
  const capabilities = useDriverCapabilities()
  const gps = useDeviceLocation(trip.id)
  const actions = useStopActions(trip.id, screen)
  const verify = useUnloadVerify(trip.id, screen)
  const stopVerify = useUnloadStopVerify(trip.id, screen)
  const [issue, setIssue] = useState(CLOSED)
  const [historySignal, setHistorySignal] = useState(0)
  const { stop, mode, arrived, items } = screen
  const delivering = mode === 'delivering'
  useStartGpsWhenDelivering(delivering, capabilities.gps, gps)
  const proof = useStopProof(trip.id, stop, delivering && arrived)
  const exceptionsQuery = useTripExceptionsQuery(trip.id, delivering && capabilities.tripExceptions)
  const exceptions = exceptionsQuery.data ?? []
  const nextItemId = items.find((entry) => !entry.unloaded)?.id
  // Lúc mở 10 kiện; lướt xuống thêm 10, kéo lên lại thấy kiện trước
  const window = useListWindow(items, FOLLOW_ITEM)
  // Không có nút chính và không có câu báo (xem trước): không vẽ chân màn trống
  const footerShown = footerStep(screen, capabilities) !== null || actions.flash !== null

  return (
    <Screen
      title={t('driver.stopTitle', { number: stop.number, total: screen.stopCount })}
      leading={
        <View style={styles.leading}>
          <IconButton icon={ArrowLeft} tone="sky" label={t('driver.toTrips')} onPress={() => router.dismissTo('/trips')} />
          <StopDot number={stop.number} />
        </View>
      }
      actions={
        <View style={styles.headActions}>
          <IconButton
            icon={FileText}
            tone="sky"
            label={t('driver.myTrips.viewDetail')}
            onPress={() => router.push(driverTripDetailPath(trip.id))}
          />
          <NotificationBell />
        </View>
      }
      below={<StopBelow trip={trip} screen={screen} />}
      scroll
      onEndReached={window.loadMore}
      footer={footerShown ? <StopFooter screen={screen} actions={actions} capabilities={capabilities} verifyPending={verify.pending || stopVerify.pending} proofMissing={proof.missing} onCompleted={onCompleted} /> : undefined}>
      <SavedAt at={savedAt} />
      <StopNotices screen={screen} />
      {delivering && exceptions.length > 0 ? (
        <TripExceptionsBanner exceptions={exceptions} onOpen={() => setHistorySignal((n) => n + 1)} />
      ) : null}
      {delivering && capabilities.gps ? (
        <GpsToggle localOnly={capabilities.gpsLocalOnly} enabled={gps.enabled} state={gps.state} background={gps.background} toggle={gps.toggle} />
      ) : null}
      <DriverNavigation screen={screen} vehicle={gps.enabled ? gps.latest ?? undefined : undefined} />
      <StopContactCard screen={screen} />
      <StopProgress screen={screen} />

      <View style={styles.actions}>
        {arrived && screen.verifiable > 0 ? (
          <>
            <Button
              write="queued"
              variant="secondary"
              icon={ScanLine}
              onPress={() => {
                stopVerify.setOpen(false)
                verify.setOpen(true)
              }}>
              {t('driver.scan.open')}
            </Button>
            <Button
              write="queued"
              variant="secondary"
              icon={ScanLine}
              onPress={() => {
                verify.setOpen(false)
                stopVerify.setOpen(true)
              }}>
              {t('driver.scan.scanStop')}
            </Button>
          </>
        ) : null}
        {arrived && capabilities.deliveryIssues && items.length > 0 ? (
          <Button write="queued" variant="secondary" icon={TriangleAlert} onPress={() => setIssue(opened)}>
            {t('driver.issue.report')}
          </Button>
        ) : null}
        {proof.available ? <ProofAction key={stop.ref} tripId={trip.id} stop={stop} saved={proof.saved} queued={proof.queued} /> : null}
        <StopMoreActions
          trip={trip}
          delivering={delivering}
          exceptions={exceptions}
          exceptionsLoading={exceptionsQuery.isLoading}
          openHistorySignal={historySignal}
          onExceptionReported={(id) => actions.show({ tone: 'success', message: t('tripException.reported', { id }) })}
        />
      </View>

      {items.length > 0 ? (
        <View style={styles.list}>
          <UnloadingRuleCallout />
          <View accessibilityLabel={t('driver.itemsTitle')}>
            {window.items.map((item, index) => (
              <DeliveryItemRow key={item.id} item={item} last={index === window.items.length - 1} isNext={item.id === nextItemId} />
            ))}
          </View>
          <ListWindowStatus window={window} />
        </View>
      ) : (
        <View style={[styles.list, styles.empty]}>
          <AppText color={colors.text2}>{t('driver.noItems')}</AppText>
        </View>
      )}

      {arrived ? (
        <AppText color={colors.text3} style={styles.center}>
          {screen.remaining > 0 ? t('driver.remaining', { count: screen.remaining }) : t('driver.allHandled')}
        </AppText>
      ) : null}

      {arrived ? (
        <>
          <PackageVerifySheet
            verify={verify}
            title={t('driver.scan.title', { number: stop.number })}
            description={t('driver.scan.description', { number: stop.number, done: screen.doneCount, total: screen.total })}
            manualAllowed={capabilities.manualConfirm}
          />
          <PackageVerifySheet
            verify={stopVerify}
            title={t('driver.scan.scanStopTitle', { number: stop.number })}
            description={t('driver.scan.scanStopDescription', { number: stop.number, done: screen.doneCount, total: screen.total })}
            manualAllowed={false}
            lockWhilePending={false}
          />
        </>
      ) : null}
      <ReportIssueSheet
        key={`issue-${issue.key}`}
        open={issue.open}
        onClose={() => setIssue(closed)}
        stopNumber={stop.number}
        items={items}
        pending={actions.reporting}
        onSubmit={actions.reportIssue}
      />
    </Screen>
  )
}

function UnloadingRuleCallout() {
  const { colors } = useTheme()
  const styles = useStyles()
  const t = useT()
  return (
    <View style={styles.rule}>
      <View style={styles.ruleHeader}>
        <ListOrdered size={20} color={colors.warning} strokeWidth={1.5} style={styles.ruleIcon} />
        <AppText variant="heading" accessibilityRole="header" style={styles.flex}>
          {t('driver.unloadingRule.title')}
        </AppText>
      </View>
      <AppText variant="label">{t('driver.unloadingRule.rule')}</AppText>
      <AppText variant="meta" color={colors.text2}>
        {t('driver.unloadingRule.note')}
      </AppText>
    </View>
  )
}

/** Phần dưới tiêu đề trên dải trời: mã chuyến (JetBrains Mono) và tên chuyến, rồi dải tiến độ theo điểm. */
function StopBelow({ trip, screen }: { trip: TripHead; screen: StopScreen }) {
  const { colors } = useTheme()
  const styles = useStyles()
  return (
    <View style={styles.below}>
      <View style={styles.tripLine}>
        <AppText variant="meta" font="mono" color={colors.skyText2} style={styles.code}>
          {trip.code}
        </AppText>
        {trip.name === undefined || trip.name === '' ? null : (
          <AppText variant="meta" color={colors.skyText2} numberOfLines={1} style={styles.flex}>
            {trip.name}
          </AppText>
        )}
      </View>
      <ProgressStrip screen={screen} />
    </View>
  )
}

/** Dải tiến độ theo điểm trong dải trời: điểm đã xong cyan, điểm hiện tại màu của điểm, điểm chưa tới mờ. Chữ "Điểm n / N" nói đủ. */
function ProgressStrip({ screen }: { screen: StopScreen }) {
  const { colors } = useTheme()
  const styles = useStyles()
  return (
    <View style={styles.strip} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {screen.stops.map(({ number, done }) => (
        <View
          key={number}
          style={[styles.segment, { backgroundColor: done ? palette.cyan[300] : number === screen.stop.number ? stopColor(number) : colors.skyTrack }]}
        />
      ))}
    </View>
  )
}

const useStyles = createStyles(({ colors }) => ({
  leading: { flexDirection: 'row', alignItems: 'center', gap: space[2] },
  headActions: { flexDirection: 'row', alignItems: 'center', gap: space[1] },
  actions: { gap: space[2] },
  list: { overflow: 'hidden', borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.bg, ...shadow.card },
  empty: { padding: space[4] },
  center: { textAlign: 'center' },
  strip: { flexDirection: 'row', gap: space[1] },
  segment: { flex: 1, height: 8, borderRadius: radius.pill },
  rule: { gap: space[1], padding: space[4], borderBottomWidth: 1, borderBottomColor: colors.lineSoft },
  ruleHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: space[2] },
  ruleIcon: { marginTop: 2, flexShrink: 0 },
  flex: { flex: 1, minWidth: 0 },
  below: { gap: space[2] },
  tripLine: { flexDirection: 'row', alignItems: 'baseline', gap: space[2] },
  code: { flexShrink: 0, fontVariant: ['tabular-nums'] },
}))
