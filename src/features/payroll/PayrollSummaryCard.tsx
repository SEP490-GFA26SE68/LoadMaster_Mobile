import { Package, Truck, Wallet } from 'lucide-react-native'
import type { ReactNode } from 'react'
import { View } from 'react-native'

import { AppText } from '@/components/AppText'
import { Banner } from '@/components/Banner'
import { Card } from '@/components/Card'
import { Chip } from '@/components/Chip'
import { useFormat, useT } from '@/lib/i18n'
import { createStyles, useTheme } from '@/theme/theme'
import { radius, space, type BadgeTone } from '@/theme/tokens'

import type { CalculatedPayrollStatement, PayrollPeriodStatus } from './payroll-model'
import { payrollPeriodParts, type PayrollPeriodKey } from './payroll-period'

/** Vừa một khối lượng hàng chục tấn kèm đơn vị ("22.795,5 kg") ở cỡ 16; ba ô không đủ chỗ trên điện thoại thì xuống hàng, không thu nhỏ số. */
const METRIC_MIN_WIDTH = 112

type PayrollHeroProps = {
  readonly period: PayrollPeriodKey
  readonly status: PayrollPeriodStatus
  /** Tên người nhận lương; rỗng thì không có dòng tên. */
  readonly name: string
  readonly totalVnd: number
  /** Hàng ô chỉ số dưới tổng tiền (`MetricTile`). */
  readonly metrics: ReactNode
  /** Nhãn trên tổng tiền; mặc định là "Tổng thu nhập <kỳ>". */
  readonly totalLabel?: string
  /** Câu của dải cảnh báo bản nháp; mặc định là câu cho người nhận lương. */
  readonly draftNotice?: string
}

/**
 * Khung tổng lương tháng dùng chung của tài xế và nhân viên kho: nền trắng, viền nhấn trái theo trạng thái, khung tổng tiền cyan dịu, hàng ô
 * chỉ số pastel; kỳ Bản nháp có thêm dải cảnh báo số liệu còn đổi.
 */
export function PayrollHero({ period, status, name, totalVnd, metrics, totalLabel, draftNotice }: PayrollHeroProps) {
  const { colors, badgeTones } = useTheme()
  const styles = useStyles()
  const t = useT()
  const format = useFormat()
  const periodLabel = t('payroll.period.label', payrollPeriodParts(period))
  const statusTone: BadgeTone = status === 'LOCKED' ? 'success' : 'warning'
  const accent = badgeTones[statusTone]

  return (
    <View style={styles.wrap}>
      <Card style={[styles.heroCard, { borderLeftColor: accent.fg }]}>
        <View style={styles.topRow}>
          <View style={styles.titleRow}>
            <View style={styles.walletBadge}>
              <Wallet color={badgeTones.cyan.fg} size={20} strokeWidth={1.75} />
            </View>
            <View style={styles.titleBlock}>
              <AppText color={colors.text3}>{totalLabel ?? t('payroll.summary.totalLabel', { period: periodLabel })}</AppText>
              {name !== '' ? (
                <AppText variant="label" color={colors.text} numberOfLines={1}>
                  {name}
                </AppText>
              ) : null}
            </View>
          </View>
          <View style={styles.chipWrap}>
            <Chip tone={statusTone} label={t(`payroll.status.${status}`)} />
          </View>
        </View>

        <View style={styles.amountBox}>
          <AppText variant="display" color={colors.primary} numberOfLines={1} adjustsFontSizeToFit style={styles.amount}>
            {format.currency(totalVnd)}
          </AppText>
        </View>

        <View testID="payroll-metrics" style={styles.metricsRow}>
          {metrics}
        </View>
      </Card>

      {status === 'DRAFT' ? <Banner tone="warning">{draftNotice ?? t('payroll.summary.draftNotice')}</Banner> : null}
    </View>
  )
}

type PayrollSummaryCardProps = {
  readonly statement: CalculatedPayrollStatement
}

/** Tổng lương tháng của tài xế: số chuyến, khối lượng (lương không tính theo km). */
export function PayrollSummaryCard({ statement }: PayrollSummaryCardProps) {
  const { badgeTones } = useTheme()
  const t = useT()
  const format = useFormat()
  return (
    <PayrollHero
      period={statement.period}
      status={statement.status}
      name={statement.driverName}
      totalVnd={statement.totalSalaryVnd}
      metrics={
        <>
          <MetricTile
            tone="azure"
            icon={<Truck color={badgeTones.azure.fg} size={15} strokeWidth={1.75} />}
            label={t('payroll.summary.trips')}
            value={format.integer(statement.trips.length)}
          />
          <MetricTile
            tone="warning"
            icon={<Package color={badgeTones.warning.fg} size={15} strokeWidth={1.75} />}
            label={t('payroll.summary.totalKg')}
            value={format.weight(statement.totalKg)}
          />
        </>
      }
    />
  )
}

/** Một ô chỉ số của `PayrollHero`: rộng ít nhất `METRIC_MIN_WIDTH`, hết chỗ thì xuống hàng và giãn hết hàng. */
export function MetricTile({
  tone,
  icon,
  label,
  value,
}: {
  readonly tone: BadgeTone
  readonly icon: ReactNode
  readonly label: string
  readonly value: string
}) {
  const { colors, badgeTones } = useTheme()
  const styles = useStyles()
  const paletteTone = badgeTones[tone]
  return (
    <View testID="payroll-metric" style={[styles.metricTile, { backgroundColor: paletteTone.bg, borderColor: paletteTone.border }]}>
      <View style={styles.metricHead}>
        {icon}
        <AppText color={colors.text2} numberOfLines={2} style={styles.metricLabel}>
          {label}
        </AppText>
      </View>
      <AppText variant="label" color={paletteTone.fg} numberOfLines={1} adjustsFontSizeToFit style={styles.metricValue}>
        {value}
      </AppText>
    </View>
  )
}

const useStyles = createStyles(({ badgeTones }) => ({
  wrap: {
    gap: space[3],
  },
  heroCard: {
    gap: space[3],
    borderRadius: radius.xl,
    borderLeftWidth: 4,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: space[2],
  },
  titleRow: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[3],
  },
  chipWrap: {
    flexShrink: 0,
  },
  walletBadge: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    backgroundColor: badgeTones.cyan.bg,
    borderWidth: 1,
    borderColor: badgeTones.cyan.border,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  titleBlock: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  amountBox: {
    paddingVertical: space[3],
    paddingHorizontal: space[4],
    borderRadius: radius.md,
    backgroundColor: badgeTones.cyan.bg,
    borderWidth: 1,
    borderColor: badgeTones.cyan.border,
  },
  amount: {
    letterSpacing: -0.5,
    fontVariant: ['tabular-nums'],
  },
  metricsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'stretch',
    gap: space[2],
  },
  metricTile: {
    flex: 1,
    minWidth: METRIC_MIN_WIDTH,
    justifyContent: 'space-between',
    gap: space[1],
    paddingVertical: space[2],
    paddingHorizontal: space[2],
    borderRadius: radius.md,
    borderWidth: 1,
  },
  metricHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[1],
  },
  metricLabel: {
    flex: 1,
    minWidth: 0,
  },
  metricValue: {
    fontVariant: ['tabular-nums'],
  },
}))
