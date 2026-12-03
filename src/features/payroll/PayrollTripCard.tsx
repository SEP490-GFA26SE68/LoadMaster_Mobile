import { useRouter } from 'expo-router'
import { ChevronRight } from 'lucide-react-native'
import { Pressable, View } from 'react-native'

import { AppText } from '@/components/AppText'
import { driverTripDetailPath } from '@/features/driver/trip-paths'
import { useFormat, useT } from '@/lib/i18n'
import { createStyles, useTheme } from '@/theme/theme'
import { space, TOUCH } from '@/theme/tokens'

import type { PayrollTripLine } from './payroll-model'

type PayrollTripCardProps = {
  readonly line: PayrollTripLine
}

/**
 * Một dòng chuyến trong "Chi tiết theo chuyến" của tài xế: mã chuyến và tiền của chuyến, dưới là khối lượng được chia. Chuyến có khoản thêm
 * (bốc xếp, hoa hồng) thì từng khoản một dòng, kèm tiền theo khối lượng. Lương không còn tính theo km. Chạm mở chi tiết chuyến.
 */
export function PayrollTripCard({ line }: PayrollTripCardProps) {
  const { colors } = useTheme()
  const styles = useStyles()
  const t = useT()
  const format = useFormat()
  const router = useRouter()
  const handling = line.handlingAmountVnd !== undefined && line.handlingAmountVnd > 0 ? line.handlingAmountVnd : undefined
  const commission = line.commissionAmountVnd !== undefined && line.commissionAmountVnd > 0 ? line.commissionAmountVnd : undefined
  const hasExtras = handling !== undefined || commission !== undefined

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('payroll.trips.openDetailHint', { code: line.tripCode })}
      onPress={() => router.push(driverTripDetailPath(line.tripId))}
      style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}>
      <View style={styles.body}>
        <View style={styles.line}>
          <AppText variant="label" font="mono" numberOfLines={1} style={styles.code}>
            {line.tripCode}
          </AppText>
          <AppText variant="label" style={styles.tabular}>
            {format.currency(line.totalAmountVnd)}
          </AppText>
        </View>
        <View style={styles.line}>
          <AppText color={colors.text3} style={styles.shrink}>
            {`${t('payroll.trips.allocatedKg')} ${format.weight(line.allocatedKg)}`}
          </AppText>
          {/* Chuyến chỉ có tiền theo khối lượng thì số đó chính là tiền của chuyến ở dòng trên — không lặp lại */}
          {hasExtras ? (
            <AppText color={colors.text3} style={styles.tabular}>
              {format.currency(line.kgAmountVnd)}
            </AppText>
          ) : null}
        </View>
        {handling === undefined ? null : <ExtraLine label={t('payroll.trips.handlingLabel')} amount={format.currency(handling)} />}
        {commission === undefined ? null : <ExtraLine label={t('payroll.trips.commissionLabel')} amount={format.currency(commission)} />}
      </View>
      <ChevronRight color={colors.text3} size={20} strokeWidth={1.5} />
    </Pressable>
  )
}

function ExtraLine({ label, amount }: { readonly label: string; readonly amount: string }) {
  const { colors } = useTheme()
  const styles = useStyles()
  return (
    <View style={styles.line}>
      <AppText color={colors.text3} style={styles.shrink}>
        {label}
      </AppText>
      <AppText color={colors.text3} style={styles.tabular}>
        {amount}
      </AppText>
    </View>
  )
}

const useStyles = createStyles(({ colors }) => ({
  row: {
    minHeight: TOUCH,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[2],
    paddingVertical: space[3],
    paddingHorizontal: space[4],
  },
  rowPressed: {
    backgroundColor: colors.surface,
  },
  body: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  line: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space[2],
  },
  code: {
    flexShrink: 1,
    fontVariant: ['tabular-nums'],
  },
  shrink: {
    flexShrink: 1,
  },
  tabular: {
    flexShrink: 0,
    fontVariant: ['tabular-nums'],
  },
}))
