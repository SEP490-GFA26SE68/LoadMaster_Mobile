import type { ReactNode } from 'react'
import { View } from 'react-native'

import { Amount } from '@/components/Amount'
import { AppText } from '@/components/AppText'
import { Banner } from '@/components/Banner'
import { Chip } from '@/components/Chip'
import { SkyStat } from '@/components/SkyStat'
import { useFormat, useT } from '@/lib/i18n'
import { createStyles, useTheme } from '@/theme/theme'
import { space } from '@/theme/tokens'

import type { CalculatedPayrollStatement, PayrollPeriodStatus } from './payroll-model'
import { payrollPeriodParts, type PayrollPeriodKey } from './payroll-period'

type PayrollSkyHeroProps = {
  readonly period: PayrollPeriodKey
  readonly status: PayrollPeriodStatus
  /** Tên người nhận lương; rỗng thì không có tên. */
  readonly name: string
  readonly totalVnd: number
  /** Các ô số liệu dưới tổng tiền (`SkyStat`). */
  readonly stats: ReactNode
  /** Nhãn trên tổng tiền; mặc định là "Tổng thu nhập <kỳ>" của phiếu một người. */
  readonly totalLabel?: string
}

/**
 * Tổng lương tháng đặt trên dải trời (`hero` của `Screen`) — phiếu lương của một người (tài xế, nhân viên kho, điều phối viên; cả khi quản
 * lý mở phiếu của họ): nhãn kỳ và tên, chip trạng thái kỳ, tổng tiền số lớn trắng với chữ "₫" nhỏ và nhạt, rồi các ô số liệu nền đặc. Dải
 * cảnh báo bản nháp nằm ở nội dung bên dưới (`PayrollDraftNotice`), không trên dải trời.
 */
export function PayrollSkyHero({ period, status, name, totalVnd, stats, totalLabel }: PayrollSkyHeroProps) {
  const { colors } = useTheme()
  const styles = useStyles()
  const t = useT()
  const format = useFormat()
  const periodLabel = t('payroll.period.label', payrollPeriodParts(period))
  return (
    <View style={styles.skyHero}>
      <View style={styles.topRow}>
        <View style={styles.titleBlock}>
          <AppText color={colors.skyText2}>{totalLabel ?? t('payroll.summary.totalLabel', { period: periodLabel })}</AppText>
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

const useStyles = createStyles(() => ({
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
}))
