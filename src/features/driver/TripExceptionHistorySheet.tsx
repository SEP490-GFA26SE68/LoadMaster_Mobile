import { ChevronRight, CircleCheck, Clock, TrafficCone } from 'lucide-react-native'
import { Pressable, View } from 'react-native'

import { AppText } from '@/components/AppText'
import { Button } from '@/components/Button'
import { Chip } from '@/components/Chip'
import { useFormat, useT } from '@/lib/i18n'
import { createStyles, useTheme } from '@/theme/theme'
import { radius, shadow, space, TOUCH } from '@/theme/tokens'

import type { DriverTripException, SheetView } from './driver-model'

function statusTone(status: DriverTripException['status']) {
  if (status === 'RESOLVED') return 'success' as const
  if (status === 'ESCALATED') return 'danger' as const
  return 'warning' as const
}

/**
 * Dòng tóm tắt ngay trên màn điểm giao khi chuyến đã có sự cố trên đường: một thẻ bấm được (cao tối thiểu 56, nền đổi nhẹ khi nhấn) nói số sự
 * cố, sự cố mới nhất và trạng thái của nó; bấm để mở danh sách. Không dải màu, không nền hổ phách — icon và chip nói mức độ.
 */
export function TripExceptionsBanner({
  exceptions,
  onOpen,
}: {
  readonly exceptions: readonly DriverTripException[]
  readonly onOpen: () => void
}) {
  const { colors, badgeTones } = useTheme()
  const styles = useStyles()
  const t = useT()
  const latest = exceptions[0]
  if (latest === undefined) return null

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('tripException.history.bannerTitle', { count: exceptions.length })}
      style={({ pressed }) => [styles.banner, pressed && styles.bannerPressed]}
      onPress={onOpen}>
      <View style={styles.bannerTop}>
        <View style={styles.bannerTitleRow}>
          <TrafficCone size={20} color={badgeTones.warning.fg} strokeWidth={1.5} />
          <AppText variant="label" style={styles.flex}>
            {t('tripException.history.bannerTitle', { count: exceptions.length })}
          </AppText>
        </View>
        <View style={styles.bannerLinkRow}>
          <AppText variant="meta" color={colors.primary}>
            {t('tripException.history.viewAll')}
          </AppText>
          <ChevronRight size={18} color={colors.primary} strokeWidth={1.5} />
        </View>
      </View>
      <View style={styles.bannerPreview}>
        <AppText variant="meta" color={colors.text2} numberOfLines={1} style={styles.flex}>
          {`${t(`common.tripExceptionTypes.${latest.type}`)} · ${t('tripException.history.delayMinutes', { minutes: latest.delayMinutes })}`}
        </AppText>
        <Chip tone={statusTone(latest.status)} label={t(`tripException.history.status.${latest.status}`)} />
      </View>
    </Pressable>
  )
}

/**
 * Nội dung tờ "Xem sự cố trên đường đã báo": mọi sự cố của chuyến, mỗi sự cố một dòng ngăn bằng đường mảnh (không thẻ lồng) — mã (JetBrains
 * Mono) và loại, trạng thái, số phút chậm, điểm, mô tả, giờ báo và ghi chú xử lý.
 */
export function useTripExceptionHistoryView({
  tripCode,
  exceptions,
  loading,
  canReport,
  onClose,
  onReportNew,
}: {
  readonly tripCode: string
  readonly exceptions: readonly DriverTripException[]
  readonly loading: boolean
  readonly canReport: boolean
  readonly onClose: () => void
  readonly onReportNew: () => void
}): SheetView {
  const { colors, badgeTones } = useTheme()
  const styles = useStyles()
  const t = useT()
  const format = useFormat()

  return {
    title: t('tripException.history.title', { id: tripCode }),
    description: t('tripException.history.description'),
    busy: false,
    footer: (
      <>
        <Button variant="secondary" style={styles.flex} onPress={onClose}>
          {t('tripException.history.close')}
        </Button>
        {canReport ? (
          <Button write style={styles.flex} onPress={onReportNew}>
            {t('tripException.history.reportNew')}
          </Button>
        ) : null}
      </>
    ),
    body: loading ? (
      <AppText color={colors.text2}>{t('tripException.history.loading')}</AppText>
    ) : exceptions.length === 0 ? (
      <View style={styles.emptyBox}>
        <TrafficCone size={24} color={colors.text3} />
        <AppText color={colors.text2} style={styles.emptyText}>
          {t('tripException.history.empty')}
        </AppText>
      </View>
    ) : (
      <View>
        {exceptions.map((item, index) => {
          const reportedLabel = item.reportedAt
            ? `${format.time(item.reportedAt)} · ${format.date(item.reportedAt)}`
            : undefined
          return (
            <View key={item.id} style={[styles.item, index > 0 && styles.divided]}>
              <View style={styles.itemHead}>
                <AppText variant="label" style={styles.flex}>
                  <AppText variant="label" font="mono">
                    {item.id}
                  </AppText>
                  {` · ${t(`common.tripExceptionTypes.${item.type}`)}`}
                </AppText>
                <Chip tone={statusTone(item.status)} label={t(`tripException.history.status.${item.status}`)} />
              </View>

              <View style={styles.metaChips}>
                <Chip
                  tone="warning"
                  label={t('tripException.history.delayMinutes', { minutes: item.delayMinutes })}
                />
                {item.stopNumber !== undefined ? (
                  <Chip tone="neutral" label={t('tripException.history.atStop', { number: item.stopNumber })} />
                ) : null}
              </View>

              {item.description ? (
                <AppText color={colors.text}>{item.description}</AppText>
              ) : null}

              {reportedLabel ? (
                <View style={styles.timeRow}>
                  <Clock size={16} color={colors.text3} strokeWidth={1.5} />
                  <AppText variant="meta" color={colors.text3}>
                    {t('tripException.history.reportedAt', { time: reportedLabel })}
                  </AppText>
                </View>
              ) : null}

              {item.resolutionNote ? (
                <View style={styles.resolution}>
                  <CircleCheck size={16} color={badgeTones.success.fg} strokeWidth={1.5} style={styles.resolutionIcon} />
                  <AppText variant="meta" color={colors.text2} style={styles.flex}>
                    {t('tripException.history.resolutionNote', { note: item.resolutionNote })}
                  </AppText>
                </View>
              ) : null}
            </View>
          )
        })}
      </View>
    ),
  }
}

const useStyles = createStyles(({ colors }) => ({
  flex: { flex: 1 },
  banner: {
    minHeight: TOUCH,
    gap: space[2],
    padding: space[4],
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.bg,
    ...shadow.card,
  },
  bannerPressed: { backgroundColor: colors.surface },
  bannerTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space[2] },
  bannerTitleRow: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space[2] },
  bannerLinkRow: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  bannerPreview: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space[2] },
  emptyBox: { alignItems: 'center', justifyContent: 'center', paddingVertical: space[5], gap: space[2] },
  emptyText: { textAlign: 'center' },
  item: { gap: space[2], paddingVertical: space[3] },
  divided: { borderTopWidth: 1, borderTopColor: colors.lineSoft },
  itemHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space[2] },
  metaChips: { flexDirection: 'row', flexWrap: 'wrap', gap: space[2] },
  timeRow: { flexDirection: 'row', alignItems: 'center', gap: space[1] },
  resolution: { flexDirection: 'row', alignItems: 'flex-start', gap: space[2] },
  resolutionIcon: { marginTop: 1, flexShrink: 0 },
}))
