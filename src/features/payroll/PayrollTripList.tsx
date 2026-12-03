import { ChevronDown, ChevronUp } from 'lucide-react-native'
import { useState, type ReactNode } from 'react'
import { Pressable, View } from 'react-native'

import { AppText } from '@/components/AppText'
import { Card } from '@/components/Card'
import { useT } from '@/lib/i18n'
import { createStyles, useTheme } from '@/theme/theme'
import { space, TOUCH } from '@/theme/tokens'

import type { PayrollTripLine } from './payroll-model'
import { PayrollTripCard } from './PayrollTripCard'

const INITIAL_VISIBLE_TRIPS = 5

type PayrollTripListProps = {
  readonly trips: readonly PayrollTripLine[]
}

/** Danh sách chuyến đóng góp thu nhập của tài xế trong kỳ; chạm một chuyến mở chi tiết chuyến. */
export function PayrollTripList({ trips }: PayrollTripListProps) {
  return <PayrollLineList trips={trips} keyOf={(line) => line.tripId} renderLine={(line) => <PayrollTripCard line={line} />} />
}

type PayrollLineListProps<T> = {
  readonly trips: readonly T[]
  readonly keyOf: (line: T) => string
  readonly renderLine: (line: T) => ReactNode
  /** Câu khi kỳ không có chuyến; mặc định là câu của tài xế. */
  readonly empty?: string
}

/**
 * Khung "Chi tiết theo chuyến" dùng chung: một thẻ, mỗi chuyến một dòng ngăn bằng đường mảnh (dòng không có khung riêng). Mặc định hiện 5
 * chuyến đầu, mở rộng khi nhiều chuyến; kỳ không có chuyến thì một câu.
 */
export function PayrollLineList<T>({ trips, keyOf, renderLine, empty }: PayrollLineListProps<T>) {
  const { colors } = useTheme()
  const styles = useStyles()
  const t = useT()
  const [expanded, setExpanded] = useState(false)

  const hasMore = trips.length > INITIAL_VISIBLE_TRIPS
  const visibleTrips = hasMore && !expanded ? trips.slice(0, INITIAL_VISIBLE_TRIPS) : trips
  const hiddenCount = trips.length - INITIAL_VISIBLE_TRIPS

  return (
    <Card style={styles.card}>
      <AppText variant="heading" accessibilityRole="header" style={styles.title}>
        {t('payroll.trips.title', { count: trips.length })}
      </AppText>

      {trips.length === 0 ? (
        <AppText color={colors.text3} style={styles.empty}>
          {empty ?? t('payroll.trips.empty')}
        </AppText>
      ) : (
        <View>
          {visibleTrips.map((line, index) => (
            <View key={keyOf(line)} style={index === 0 ? undefined : styles.divided}>
              {renderLine(line)}
            </View>
          ))}

          {hasMore ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => setExpanded((prev) => !prev)}
              style={({ pressed }) => [styles.toggleButton, pressed && styles.toggleButtonPressed]}>
              <AppText variant="label" color={colors.primary}>
                {expanded ? t('payroll.trips.showLess') : t('payroll.trips.showMore', { count: hiddenCount })}
              </AppText>
              {expanded ? (
                <ChevronUp color={colors.primary} size={18} strokeWidth={2} />
              ) : (
                <ChevronDown color={colors.primary} size={18} strokeWidth={2} />
              )}
            </Pressable>
          ) : null}
        </View>
      )}
    </Card>
  )
}

const useStyles = createStyles(({ colors }) => ({
  // Dòng chuyến chạm sát hai mép trong của thẻ để đường kẻ và nền khi nhấn chạy hết bề ngang
  card: {
    paddingHorizontal: 0,
    paddingBottom: space[1],
    gap: space[1],
  },
  title: {
    paddingHorizontal: space[4],
  },
  empty: {
    paddingHorizontal: space[4],
    paddingBottom: space[3],
  },
  divided: {
    borderTopWidth: 1,
    borderTopColor: colors.lineSoft,
  },
  toggleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space[1],
    minHeight: TOUCH,
    borderTopWidth: 1,
    borderTopColor: colors.lineSoft,
  },
  toggleButtonPressed: {
    backgroundColor: colors.surface,
  },
}))
