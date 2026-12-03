import type { ReactNode } from 'react'
import { View } from 'react-native'

import { Amount } from '@/components/Amount'
import { AppText } from '@/components/AppText'
import { Banner } from '@/components/Banner'
import { Card } from '@/components/Card'
import { Chip } from '@/components/Chip'
import { SkyStat } from '@/components/SkyStat'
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

type PayrollSkyHeroProps = {
  readonly period: PayrollPeriodKey
  readonly status: PayrollPeriodStatus
  /** Tên người nhận lương; rỗng thì không có tên. */
  readonly name: string
  readonly totalVnd: number
  /** Các ô số liệu dưới tổng tiền (`SkyStat`). */
  readonly stats: ReactNode
}

/**
 * Tổng lương tháng đặt trên dải trời (`hero` của `Screen`) — phiếu lương của một người (tài xế, nhân viên kho, điều phối viên; cả khi quản
 * lý mở phiếu của họ): nhãn kỳ và tên, chip trạng thái kỳ, tổng tiền số lớn trắng với chữ "₫" nhỏ và nhạt, rồi các ô số liệu nền đặc. Dải
 * cảnh báo bản nháp nằm ở nội dung bên dưới (`PayrollDraftNotice`), không trên dải trời.
 */
export function PayrollSkyHero({ period, status, name, totalVnd, stats }: PayrollSkyHeroProps) {
  const { colors } = useTheme()
  const styles = useStyles()
  const t = useT()
  const format = useFormat()
  const periodLabel = t('payroll.period.label', payrollPeriodParts(period))
  return (
    <View style={styles.skyHero}>
      <View style={styles.topRow}>
        <View style={styles.titleBlock}>
          <AppText color={colors.skyText2}>{t('payroll.summary.totalLabel', { period: periodLabel })}</AppText>
          {name !== '' ? (
            <AppText variant="label" color={colors.skyText} numberOfLines={1}>
              {name}
            </AppText>
          ) : null}
        </View>
        <Chip tone={status === 'LOCKED' ? 'success' : 'warning'} label={t(`payroll.status.${status}`)} onSky />
      </View>
      <Amount testID="payroll-total" value={format.currency(totalVnd)} variant="figure" color={colors.skyText} unitColor={colors.skyText2} fit style={styles.figure} />
      <View testID="payroll-metrics" style={styles.statsRow}>
        {stats}
      </View>
    </View>
  )
}

/** Dải cảnh báo của kỳ Bản nháp, đặt đầu nội dung dưới phần tổng; kỳ đã chốt thì không có gì. */
export function PayrollDraftNotice({ status, notice }: { readonly status: PayrollPeriodStatus; readonly notice?: string }) {
  const t = useT()
  if (status !== 'DRAFT') return null
  return <Banner tone="warning">{notice ?? t('payroll.summary.draftNotice')}</Banner>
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

        <Amount value={format.currency(totalVnd)} variant="display" unitColor={colors.text3} fit style={styles.amount} />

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

/** Tổng lương tháng của tài xế trên dải trời: số chuyến, khối lượng (lương không tính theo km). */
export function PayrollSummaryHero({ statement }: PayrollSummaryCardProps) {
  const t = useT()
  const format = useFormat()
  return (
    <PayrollSkyHero
      period={statement.period}
      status={statement.status}
      name={statement.driverName}
      totalVnd={statement.totalSalaryVnd}
      stats={
        <>
          <SkyStat testID="payroll-metric" label={t('payroll.summary.trips')} value={format.integer(statement.trips.length)} />
          <SkyStat testID="payroll-metric" label={t('payroll.summary.totalKg')} value={format.weight(statement.totalKg)} />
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
  skyHero: {
    gap: space[3],
  },
  figure: {
    letterSpacing: -0.5,
  },
  statsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space[2],
    marginTop: space[1],
  },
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
