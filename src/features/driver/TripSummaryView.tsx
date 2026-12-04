import { useRouter } from 'expo-router'
import { ArrowLeft, CircleCheck, Clock, TriangleAlert } from 'lucide-react-native'
import type { ReactNode } from 'react'
import { View } from 'react-native'

import { AppText } from '@/components/AppText'
import { Button } from '@/components/Button'
import { Card } from '@/components/Card'
import { IconButton } from '@/components/IconButton'
import { Screen } from '@/components/Screen'
import { SkyStat } from '@/components/SkyStat'
import { StopDot } from '@/components/StopDot'
import { useFormat, useT } from '@/lib/i18n'
import { darkBadgeTones } from '@/theme/dark'
import { createStyles, useTheme } from '@/theme/theme'
import { space } from '@/theme/tokens'

import { CODE_MARK, CodeSentence } from './CodeSentence'
import type { TripHead, TripSummaryModel } from './driver-model'

/**
 * Tổng kết chuyến (như `TripSummary` của web) khi giao xong điểm cuối, và khi mở lại một chuyến đã hoàn thành. Phần đầu trên dải trời: dấu
 * xong, "Đã giao xong chuyến TRIP-…" (mã viết mono), tên chuyến, ba ô số (số điểm giao, kiện đã giao, sự cố) và giờ chạy. Dưới là các sự cố
 * (loại, kiện, ghi chú) và danh sách điểm (giờ hoàn tất, số kiện, số sự cố, dấu kiểm) — dòng ngăn bằng đường mảnh trong một thẻ. Mọi số đọc
 * từ nguồn dữ liệu; nguồn chưa có số liệu tổng kết thì chỉ một câu nói vậy. Chân màn là nút về danh sách chuyến.
 */
export function TripSummaryView({ trip, summary }: { trip: TripHead; summary: TripSummaryModel | undefined }) {
  const { colors } = useTheme()
  const t = useT()
  const router = useRouter()
  const toTrips = () => router.dismissTo('/trips')
  return (
    <Screen
      title={t('driver.tripSummary.title')}
      leading={<IconButton icon={ArrowLeft} tone="sky" label={t('driver.toTrips')} onPress={toTrips} />}
      scroll
      hero={<SummaryHero trip={trip} summary={summary} />}
      footer={<Button onPress={toTrips}>{t('driver.toTrips')}</Button>}>
      {summary === undefined ? <AppText color={colors.text2}>{t('driver.tripSummary.unavailable', { tripId: trip.code })}</AppText> : <SummaryBody summary={summary} />}
    </Screen>
  )
}

/** Phần đầu trên dải trời: dấu xong, câu kèm mã chuyến, tên chuyến, ba ô số và giờ chạy (chỉ khi nguồn có số liệu tổng kết). */
function SummaryHero({ trip, summary }: { trip: TripHead; summary: TripSummaryModel | undefined }) {
  const { colors } = useTheme()
  const styles = useStyles()
  const t = useT()
  const format = useFormat()
  const startedAt = summary?.startedAt
  const completedAt = summary?.completedAt
  const timeRange =
    startedAt === undefined || completedAt === undefined
      ? undefined
      : t('driver.tripSummary.timeRange', { start: format.time(startedAt), end: format.time(completedAt), date: format.date(startedAt) })
  return (
    <View style={styles.hero}>
      <View style={styles.heroHead}>
        <CircleCheck color={darkBadgeTones.success.fg} size={28} strokeWidth={1.5} style={styles.heroIcon} />
        <View style={styles.flex}>
          <CodeSentence
            variant="heading"
            color={colors.skyText}
            accessibilityRole="header"
            sentence={t('driver.tripSummary.heading', { tripId: CODE_MARK })}
            code={trip.code}
          />
          {trip.name === undefined || trip.name === '' ? null : <AppText color={colors.skyText2}>{trip.name}</AppText>}
        </View>
      </View>
      {summary === undefined ? null : (
        <View style={styles.stats}>
          <SkyStat label={t('driver.tripSummary.stops')} value={format.integer(summary.stopCount)} />
          <SkyStat label={t('driver.tripSummary.delivered')} value={format.integer(summary.delivered)} />
          <SkyStat label={t('driver.tripSummary.issues')} value={format.integer(summary.issues.length)} />
        </View>
      )}
      {timeRange === undefined ? null : (
        <View style={styles.timeLine} accessible accessibilityLabel={`${t('driver.tripSummary.time')}: ${timeRange}`}>
          <Clock color={colors.skyText2} size={18} strokeWidth={1.5} style={styles.heroIcon} />
          <AppText color={colors.skyText2} style={[styles.flex, styles.tabular]}>
            {timeRange}
          </AppText>
        </View>
      )}
    </View>
  )
}

function SummaryBody({ summary }: { summary: TripSummaryModel }) {
  const { colors, badgeTones } = useTheme()
  const styles = useStyles()
  const t = useT()
  const format = useFormat()
  const { issues, stops } = summary
  return (
    <>
      <Section title={t('driver.tripSummary.issues')}>
        {issues.length === 0 ? (
          <AppText color={colors.text2}>{t('driver.tripSummary.noIssues')}</AppText>
        ) : (
          <Card style={styles.list}>
            {issues.map((issue, index) => (
              <View key={`${issue.stop}-${issue.item?.id ?? 'stop'}-${index}`} style={[styles.issue, index > 0 && styles.divided]}>
                <View style={styles.line}>
                  <TriangleAlert color={badgeTones.warning.fg} size={18} strokeWidth={1.5} />
                  <AppText variant="label">{t(`common.deliveryIssueKinds.${issue.kind}`)}</AppText>
                </View>
                {issue.item === undefined ? (
                  <AppText style={styles.tabular}>{t('driver.tripSummary.wholeStop', { stop: issue.stop })}</AppText>
                ) : (
                  <CodeSentence sentence={t('driver.tripSummary.issueWhere', { id: CODE_MARK, stop: issue.stop })} code={issue.item.id} style={styles.tabular} />
                )}
                {issue.item === undefined || issue.item.name === '' ? null : <AppText color={colors.text2}>{issue.item.name}</AppText>}
                {issue.note === '' ? null : <AppText>{issue.note}</AppText>}
              </View>
            ))}
          </Card>
        )}
      </Section>

      {stops.length === 0 ? null : (
        <Section title={t('driver.tripSummary.stopsTitle')}>
          <Card style={styles.list}>
            {stops.map((stop, index) => {
              const line =
                stop.completedAt !== undefined
                  ? t('driver.tripSummary.stopLine', { time: format.time(stop.completedAt), count: stop.delivered })
                  : t('driver.stopList.state.waiting')
              const issuesLine = stop.issues > 0 ? t('driver.myTrips.issues', { count: stop.issues }) : undefined
              const done = stop.completedAt !== undefined
              return (
                <View
                  key={stop.number}
                  accessible
                  accessibilityLabel={[t('common.stop', { number: stop.number }), stop.name, line, ...(issuesLine === undefined ? [] : [issuesLine]), ...(done ? [t('driver.stopList.state.done')] : [])].join(', ')}
                  style={[styles.stop, index > 0 && styles.divided]}>
                  <StopDot number={stop.number} />
                  <View style={styles.flex}>
                    <AppText variant="label">{stop.name}</AppText>
                    <AppText color={colors.text2}>
                      {line}
                      {issuesLine === undefined ? null : <AppText variant="label" color={badgeTones.warning.fg}>{` · ${issuesLine}`}</AppText>}
                    </AppText>
                  </View>
                  {done ? <CircleCheck color={badgeTones.success.fg} size={24} strokeWidth={1.5} /> : null}
                </View>
              )
            })}
          </Card>
        </Section>
      )}
    </>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  const styles = useStyles()
  return (
    <View style={styles.section}>
      <AppText variant="heading" accessibilityRole="header">
        {title}
      </AppText>
      {children}
    </View>
  )
}

const useStyles = createStyles(({ colors }) => ({
  hero: { gap: space[3] },
  heroHead: { flexDirection: 'row', alignItems: 'flex-start', gap: space[3] },
  heroIcon: { marginTop: 2, flexShrink: 0 },
  stats: { flexDirection: 'row', flexWrap: 'wrap', gap: space[3] },
  timeLine: { flexDirection: 'row', alignItems: 'flex-start', gap: space[2] },
  section: { gap: space[2] },
  // Thẻ chỉ là khung của danh sách: dòng tự lo lề trong và đường kẻ
  list: { padding: 0, gap: 0, overflow: 'hidden' },
  divided: { borderTopWidth: 1, borderTopColor: colors.lineSoft },
  issue: { gap: space[1], paddingHorizontal: space[4], paddingVertical: space[3] },
  stop: { minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: space[3], paddingHorizontal: space[4], paddingVertical: space[2] },
  line: { flexDirection: 'row', alignItems: 'center', gap: space[2] },
  tabular: { fontVariant: ['tabular-nums'] },
  flex: { flex: 1 },
}))
