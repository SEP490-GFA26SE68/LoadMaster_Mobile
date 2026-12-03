import type { ReactNode } from 'react'
import { View } from 'react-native'

import { AppText } from '@/components/AppText'
import { Banner } from '@/components/Banner'
import { Card } from '@/components/Card'
import { Chip } from '@/components/Chip'
import { useFormat, useT } from '@/lib/i18n'
import { createStyles, useTheme } from '@/theme/theme'
import { space, type BadgeTone } from '@/theme/tokens'

import type { CalculatedPayrollStatement, PayrollPeriodStatus } from './payroll-model'
import { payrollPeriodParts, type PayrollPeriodKey } from './payroll-period'

/** Vừa một khối lượng hàng chục tấn kèm đơn vị ("22.795,5 kg") ở cỡ 16; ba chỉ số không đủ chỗ trên điện thoại thì xuống hàng, không thu nhỏ số. */
const METRIC_MIN_WIDTH = 112

type PayrollHeroProps = {
  readonly period: PayrollPeriodKey
  readonly status: PayrollPeriodStatus
  /** Tên người nhận lương; rỗng thì không có dòng tên. */
  readonly name: string
  readonly totalVnd: number
  /** Hàng chỉ số dưới tổng tiền (`MetricTile`). */
  readonly metrics: ReactNode
  /** Nhãn trên tổng tiền; mặc định là "Tổng thu nhập <kỳ>". */
  readonly totalLabel?: string
  /** Câu của dải cảnh báo bản nháp; mặc định là câu cho người nhận lương. */
  readonly draftNotice?: string
}

/**
 * Khung tổng lương tháng dùng chung (tài xế, nhân viên kho, điều phối viên, bảng lương của quản lý): thẻ thường, không dải màu; trạng thái kỳ
 * chỉ nằm ở chip. Tổng tiền là số lớn cùng màu chữ, hàng chỉ số ngăn bằng một đường mảnh — không ô màu. Kỳ Bản nháp có thêm dải cảnh báo.
 */
export function PayrollHero({ period, status, name, totalVnd, metrics, totalLabel, draftNotice }: PayrollHeroProps) {
  const { colors } = useTheme()
  const styles = useStyles()
  const t = useT()
  const format = useFormat()
  const periodLabel = t('payroll.period.label', payrollPeriodParts(period))
  const statusTone: BadgeTone = status === 'LOCKED' ? 'success' : 'warning'

  return (
    <View style={styles.wrap}>
      <Card>
        <View style={styles.topRow}>
          <View style={styles.titleBlock}>
            <AppText color={colors.text3}>{totalLabel ?? t('payroll.summary.totalLabel', { period: periodLabel })}</AppText>
            {name !== '' ? (
              <AppText variant="label" numberOfLines={1}>
                {name}
              </AppText>
            ) : null}
          </View>
          <Chip tone={statusTone} label={t(`payroll.status.${status}`)} />
        </View>

        <AppText variant="display" numberOfLines={1} adjustsFontSizeToFit style={styles.amount}>
          {format.currency(totalVnd)}
        </AppText>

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
          <MetricTile label={t('payroll.summary.trips')} value={format.integer(statement.trips.length)} />
          <MetricTile label={t('payroll.summary.totalKg')} value={format.weight(statement.totalKg)} />
        </>
      }
    />
  )
}

/**
 * Một chỉ số của `PayrollHero`: nhãn trên, số dưới, cùng màu chữ như mọi số khác — màu không nói số tốt hay xấu. Rộng ít nhất
 * `METRIC_MIN_WIDTH`, hết chỗ thì xuống hàng và giãn hết hàng.
 */
export function MetricTile({ label, value }: { readonly label: string; readonly value: string }) {
  const { colors } = useTheme()
  const styles = useStyles()
  return (
    <View testID="payroll-metric" style={styles.metric}>
      <AppText color={colors.text3} numberOfLines={2}>
        {label}
      </AppText>
      <AppText variant="label" numberOfLines={1} adjustsFontSizeToFit style={styles.tabular}>
        {value}
      </AppText>
    </View>
  )
}

const useStyles = createStyles(({ colors }) => ({
  wrap: {
    gap: space[3],
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: space[2],
  },
  titleBlock: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  amount: {
    letterSpacing: -0.5,
    fontVariant: ['tabular-nums'],
  },
  metricsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'stretch',
    columnGap: space[4],
    rowGap: space[3],
    paddingTop: space[3],
    borderTopWidth: 1,
    borderTopColor: colors.lineSoft,
  },
  metric: {
    flex: 1,
    minWidth: METRIC_MIN_WIDTH,
    gap: 2,
  },
  tabular: {
    fontVariant: ['tabular-nums'],
  },
}))
