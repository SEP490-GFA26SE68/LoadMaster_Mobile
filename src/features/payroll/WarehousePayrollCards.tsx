import { View } from 'react-native'

import { AppText } from '@/components/AppText'
import { useShareColors } from '@/components/ShareBar'
import { SkyStat } from '@/components/SkyStat'
import { useFormat, useT } from '@/lib/i18n'
import { createStyles, useTheme } from '@/theme/theme'
import { space, TOUCH } from '@/theme/tokens'

import { BreakdownRow, PayrollBreakdownShell } from './PayrollBreakdownCard'
import { PayrollDraftNotice, PayrollSkyHero } from './PayrollSummaryCard'
import { PayrollLineList } from './PayrollTripList'
import type { CalculatedWarehousePayroll, WarehousePayrollTripLine } from './warehouse-payroll-model'

type CardProps = {
  readonly statement: CalculatedWarehousePayroll
}

/** Tổng lương tháng của nhân viên kho trên dải trời (`hero` của `Screen`): số chuyến, số kiện, khối lượng đã xếp. */
export function WarehousePayrollSummaryHero({ statement }: CardProps) {
  const t = useT()
  const format = useFormat()
  return (
    <PayrollSkyHero
      period={statement.period}
      status={statement.status}
      name={statement.workerName}
      totalVnd={statement.totalSalaryVnd}
      stats={
        <>
          <SkyStat testID="payroll-metric" label={t('payroll.warehouse.summary.trips')} value={format.integer(statement.trips.length)} />
          <SkyStat testID="payroll-metric" label={t('payroll.warehouse.summary.packages')} value={format.integer(statement.loadedPackages)} />
          <SkyStat testID="payroll-metric" label={t('payroll.warehouse.summary.loadedKg')} value={format.weight(statement.loadedKg)} />
        </>
      }
    />
  )
}

/** Chi tiết thu nhập của nhân viên kho: lương cứng, tiền theo khối lượng xếp, KPI tháng và thưởng KPI. */
export function WarehousePayrollBreakdownCard({ statement }: CardProps) {
  const t = useT()
  const format = useFormat()
  const kpiTargetKg = statement.kpiTargetKg
  const parts = [statement.baseSalaryVnd, statement.loadedAmountVnd, statement.kpiBonusVnd]
  const swatches = useShareColors(parts)
  const [baseColor, loadedColor, bonusColor] = swatches
  return (
    <>
    <PayrollDraftNotice status={statement.status} />
    <PayrollBreakdownShell totalVnd={statement.totalSalaryVnd} shares={parts.map((value, index) => ({ value, color: swatches[index] }))}>
      <BreakdownRow
        label={t('payroll.breakdown.baseSalary')}
        hint={statement.baseSalaryVnd === 0 ? t('payroll.breakdown.baseSalaryInactiveHint') : undefined}
        amount={format.currency(statement.baseSalaryVnd)}
        swatch={baseColor}
      />
      <BreakdownRow
        label={t('payroll.warehouse.breakdown.loadedAmount')}
        hint={t('payroll.breakdown.kgFormula', { kg: format.weight(statement.loadedKg), rate: format.currency(statement.rateVndPerKg) })}
        amount={format.currency(statement.loadedAmountVnd)}
        swatch={loadedColor}
      />
      {kpiTargetKg === undefined ? null : (
        <BreakdownRow
          label={t('payroll.breakdown.kpiMonth')}
          hint={t('payroll.warehouse.breakdown.kpiProgress', { totalKg: format.weight(statement.loadedKg), targetKg: format.weight(kpiTargetKg) })}
          tone={statement.kpiAchieved === true ? 'success' : undefined}
          amount={
            statement.kpiAchieved === true
              ? t('payroll.breakdown.kpiAchieved')
              : statement.kpiAchieved === false
                ? t('payroll.breakdown.kpiNotAchieved')
                : undefined
          }
        />
      )}
      {statement.kpiBonusVnd !== undefined && statement.kpiBonusVnd > 0 ? (
        <BreakdownRow label={t('payroll.breakdown.kpiBonus')} amount={format.currency(statement.kpiBonusVnd)} swatch={bonusColor} />
      ) : null}
      {statement.penaltyVnd !== undefined && statement.penaltyVnd > 0 ? (
        <BreakdownRow
          label={t('payroll.breakdown.penalty')}
          hint={statement.penaltyNote}
          tone="danger"
          amount={t('payroll.breakdown.penaltyAmount', { amount: format.currency(statement.penaltyVnd) })}
        />
      ) : null}
    </PayrollBreakdownShell>
    </>
  )
}

/** Danh sách chuyến nhân viên kho đã xếp trong kỳ; chỉ đọc (nhân viên kho không mở được chi tiết chuyến). */
export function WarehousePayrollTripList({ trips, empty }: { readonly trips: readonly WarehousePayrollTripLine[]; readonly empty?: string }) {
  const t = useT()
  return (
    <PayrollLineList
      trips={trips}
      keyOf={(line) => line.tripId}
      renderLine={(line) => <WarehousePayrollTripRow line={line} />}
      empty={empty ?? t('payroll.warehouse.trips.empty')}
    />
  )
}

/** Một dòng chuyến đã xếp: mã chuyến và ngày xếp, dưới là số kiện và khối lượng — cùng màu chữ, không khung riêng. */
function WarehousePayrollTripRow({ line }: { readonly line: WarehousePayrollTripLine }) {
  const { colors } = useTheme()
  const styles = useStyles()
  const t = useT()
  const format = useFormat()
  return (
    <View style={styles.row}>
      <View style={styles.line}>
        <AppText variant="label" font="mono" style={styles.code}>
          {line.tripCode}
        </AppText>
        <AppText variant="label" style={styles.tabular}>
          {format.weight(line.loadedKg)}
        </AppText>
      </View>
      <View style={styles.line}>
        <AppText color={colors.text3}>{t('payroll.warehouse.trips.packages', { count: format.integer(line.loadedPackages) })}</AppText>
        {line.loadedDate === null ? null : (
          // Ngày xếp là ngày lịch Việt Nam: neo giữa trưa giờ Việt Nam để múi giờ của máy không đẩy sang ngày khác
          <AppText color={colors.text3}>
            {t('payroll.warehouse.trips.loadedOn', { date: format.date(`${line.loadedDate}T12:00:00+07:00`) })}
          </AppText>
        )}
      </View>
    </View>
  )
}

const useStyles = createStyles(() => ({
  row: {
    minHeight: TOUCH,
    justifyContent: 'center',
    gap: 2,
    paddingVertical: space[3],
    paddingHorizontal: space[4],
  },
  line: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    columnGap: space[2],
  },
  code: {
    flexShrink: 1,
  },
  tabular: {
    fontVariant: ['tabular-nums'],
  },
}))
