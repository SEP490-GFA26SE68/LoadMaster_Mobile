import { ArrowLeft, CircleCheck, PackageCheck, TriangleAlert, Undo2, type LucideIcon } from 'lucide-react-native'
import type { ReactNode } from 'react'
import { View } from 'react-native'

import { AppText } from '@/components/AppText'
import { Banner } from '@/components/Banner'
import { Button } from '@/components/Button'
import { Card } from '@/components/Card'
import { IconButton } from '@/components/IconButton'
import { Screen } from '@/components/Screen'
import { StopDot } from '@/components/StopDot'
import { useT } from '@/lib/i18n'
import { createStyles, useTheme } from '@/theme/theme'
import { space } from '@/theme/tokens'

import { CODE_MARK, CodeSentence } from './CodeSentence'
import type { StopOutcome, TripHead } from './driver-model'

type StopOutcomeViewProps = {
  trip: TripHead
  outcome: StopOutcome
  onBackToTrip: () => void
  onToTrips: () => void
}

/**
 * Màn xen giữa sau khi tài xế xác nhận hoàn tất một điểm: còn điểm phía sau thì nói đã giao xong điểm này và nút quay lại chuyến (điểm
 * kế tiếp); điểm cuối thì nói hoàn thành chuyến và nút về Chuyến của tôi. Có sự cố thì heading khác — kiện vẫn giao, bên gửi và bên nhận tự bàn.
 */
export function StopOutcomeView({ trip, outcome, onBackToTrip, onToTrips }: StopOutcomeViewProps) {
  const { colors, badgeTones } = useTheme()
  const styles = useStyles()
  const t = useT()
  const { tripCompleted, pickup, stopNumber, stopName, issues, next } = outcome
  const withIssues = issues > 0 || outcome.returned.length > 0
  const remainingCount = Math.max(0, outcome.stopCount - stopNumber)
  // Điểm cuối: câu kèm mã chuyến, dựng bằng `CodeSentence` để mã viết mono
  const heading = withIssues
    ? t(pickup ? 'driver.stopOutcome.headingPickupWithIssues' : 'driver.stopOutcome.headingWithIssues', { number: stopNumber })
    : t(pickup ? 'driver.stopOutcome.headingPickup' : 'driver.stopOutcome.heading', { number: stopNumber })
  const title = tripCompleted
    ? t('driver.stopOutcome.tripDoneTitle')
    : t(pickup ? 'driver.stopOutcome.titlePickup' : 'driver.stopOutcome.title', { number: stopNumber })
  const Icon = withIssues ? TriangleAlert : CircleCheck
  const iconColor = withIssues ? badgeTones.warning.fg : badgeTones.success.fg
  const facts: readonly { key: string; icon: LucideIcon; label: string; warn: boolean }[] = [
    ...(outcome.delivered > 0 ? [{ key: 'delivered', icon: CircleCheck, label: t('driver.stopOutcome.delivered', { count: outcome.delivered }), warn: false }] : []),
    ...(outcome.picked > 0 ? [{ key: 'picked', icon: PackageCheck, label: t('driver.stopOutcome.picked', { count: outcome.picked }), warn: false }] : []),
    ...(outcome.returned.length > 0
      ? [{ key: 'returned', icon: Undo2, label: t('driver.stopOutcome.returned', { count: outcome.returned.length }), warn: true }]
      : []),
    ...(issues > 0 ? [{ key: 'issues', icon: TriangleAlert, label: t('driver.stopOutcome.issues', { count: issues }), warn: true }] : []),
  ]
  const continueLabel = next === undefined ? t('driver.stopOutcome.backToTrip') : t('driver.stopOutcome.continueNext', { number: next.number })

  return (
    <Screen
      title={title}
      leading={<IconButton icon={ArrowLeft} tone="sky" label={tripCompleted ? t('driver.toTrips') : t('driver.stopOutcome.backToTrip')} onPress={tripCompleted ? onToTrips : onBackToTrip} />}
      scroll
      footer={
        tripCompleted ? (
          <Button onPress={onToTrips}>{t('driver.toTrips')}</Button>
        ) : (
          <Button write="queued" onPress={onBackToTrip}>
            {continueLabel}
          </Button>
        )
      }>
      <Card style={styles.hero}>
        <Icon color={iconColor} size={40} strokeWidth={1.5} />
        {tripCompleted ? (
          <CodeSentence
            variant="heading"
            accessibilityRole="header"
            style={styles.center}
            sentence={t('driver.stopOutcome.tripDoneHeading', { tripId: CODE_MARK })}
            code={trip.code}
          />
        ) : (
          <AppText variant="heading" accessibilityRole="header" style={styles.center}>
            {heading}
          </AppText>
        )}
        <View style={styles.stopLine}>
          <StopDot number={stopNumber} />
          <AppText variant="label" style={styles.flex}>
            {stopName}
          </AppText>
        </View>
      </Card>

      {facts.length === 0 ? null : (
        <Card style={styles.facts}>
          {facts.map((fact, index) => (
            <Fact key={fact.key} icon={fact.icon} label={fact.label} warn={fact.warn} divided={index > 0}>
              {fact.key === 'returned'
                ? outcome.returned.map((item) => (
                    <AppText key={item.id} color={colors.text2}>
                      <AppText font="mono" color={colors.text}>
                        {item.label}
                      </AppText>
                      {` · ${item.name}`}
                    </AppText>
                  ))
                : undefined}
            </Fact>
          ))}
        </Card>
      )}

      {tripCompleted ? (
        <Banner tone={withIssues ? 'warning' : 'success'}>{t('driver.stopOutcome.tripDoneDescription')}</Banner>
      ) : remainingCount > 0 ? (
        <Banner tone="info">{t('driver.stopOutcome.remaining', { count: remainingCount })}</Banner>
      ) : (
        <Banner tone="info">{t('driver.stopOutcome.remainingUnknown')}</Banner>
      )}
      {tripCompleted || next === undefined ? null : <AppText color={colors.text2}>{t('driver.stopOutcome.next', { number: next.number, name: next.name })}</AppText>}

      {withIssues ? <Banner tone="warning">{t('driver.stopOutcome.problemNote')}</Banner> : null}
    </Screen>
  )
}

/** Một dòng số liệu của màn kết quả: icon (hổ phách khi là kiện hoàn trả hay sự cố) và chữ; các dòng ngăn bằng đường mảnh. */
function Fact({
  icon: FactIcon,
  label,
  warn,
  divided,
  children,
}: {
  icon: LucideIcon
  label: string
  warn: boolean
  divided: boolean
  children?: ReactNode
}) {
  const { badgeTones } = useTheme()
  const styles = useStyles()
  return (
    <View style={[styles.fact, divided && styles.divided]}>
      <View style={styles.factLine} accessible accessibilityLabel={label}>
        <FactIcon color={warn ? badgeTones.warning.fg : badgeTones.success.fg} size={20} strokeWidth={1.5} style={styles.factIcon} />
        <AppText variant="label" style={styles.flex}>
          {label}
        </AppText>
      </View>
      {children === undefined ? null : <View style={styles.factItems}>{children}</View>}
    </View>
  )
}

const useStyles = createStyles(({ colors }) => ({
  hero: { alignItems: 'center', gap: space[3] },
  center: { textAlign: 'center' },
  stopLine: { flexDirection: 'row', alignItems: 'center', gap: space[3], alignSelf: 'stretch' },
  flex: { flex: 1 },
  // Thẻ chỉ là khung: mỗi dòng tự lo lề trong và đường kẻ
  facts: { padding: 0, gap: 0, overflow: 'hidden' },
  fact: { gap: space[1], paddingHorizontal: space[4], paddingVertical: space[3] },
  divided: { borderTopWidth: 1, borderTopColor: colors.lineSoft },
  factLine: { flexDirection: 'row', alignItems: 'flex-start', gap: space[2] },
  factIcon: { marginTop: 2, flexShrink: 0 },
  factItems: { gap: space[1], paddingLeft: 20 + space[2] },
}))
