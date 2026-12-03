import type { ReactNode } from 'react'
import { View } from 'react-native'

import { AppText } from '@/components/AppText'
import { Card } from '@/components/Card'
import { useFormat, useT } from '@/lib/i18n'
import { createStyles, useTheme } from '@/theme/theme'
import { space } from '@/theme/tokens'

import type { CalculatedPayrollStatement } from './payroll-model'
import { decimalText, percentText } from './payroll-number'

type PayrollBreakdownCardProps = {
  readonly statement: CalculatedPayrollStatement
}

/** Bảng chi tiết từng khoản thu nhập của tài xế, đọc như một tờ phiếu lương: tên khoản, công thức, số tiền; dòng tổng ở cuối. */
export function PayrollBreakdownCard({ statement }: PayrollBreakdownCardProps) {
  const t = useT()
  const format = useFormat()

  // Hoa hồng = kg × cước/kg × % hoa hồng. Thiếu % thì không ghi công thức: ghi thiếu một thừa số là ghi sai số tiền.
  const kgFormula =
    statement.commissionPercent === undefined
      ? undefined
      : t('payroll.breakdown.commissionFormula', {
          kg: format.weight(statement.totalKg),
          rate: format.currency(statement.rateVndPerKg),
          percent: decimalText(format, statement.commissionPercent),
        })
  // Tiền bốc dỡ chỉ tính trên chuyến tài xế tự bốc nên không ghi số kg của cả kỳ vào công thức
  const handlingFormula =
    statement.handlingFeeVndPerKg === undefined || statement.handlingDriverPercent === undefined
      ? undefined
      : t('payroll.breakdown.handlingFormula', {
          fee: format.currency(statement.handlingFeeVndPerKg),
          percent: percentText(format, statement.handlingDriverPercent),
        })

  return (
    <PayrollBreakdownShell totalVnd={statement.totalSalaryVnd}>
      <BreakdownRow
        label={t('payroll.breakdown.baseSalary')}
        hint={statement.baseSalaryVnd === 0 ? t('payroll.breakdown.baseSalaryInactiveHint') : undefined}
        amount={format.currency(statement.baseSalaryVnd)}
      />
      <BreakdownRow label={t('payroll.breakdown.kgAmount')} hint={kgFormula} amount={format.currency(statement.kgAmountVnd)} />

      {statement.kpiTargetKg === undefined ? null : (
        <BreakdownRow
          label={t('payroll.breakdown.kpiMonth')}
          hint={t('payroll.breakdown.kpiProgress', {
            targetKg: format.weight(statement.kpiTargetKg),
            totalKg: format.weight(statement.totalKg),
          })}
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
        <BreakdownRow label={t('payroll.breakdown.kpiBonus')} amount={format.currency(statement.kpiBonusVnd)} />
      ) : null}

      {statement.handlingAmountVnd !== undefined && statement.handlingAmountVnd > 0 ? (
        <BreakdownRow
          label={t('payroll.breakdown.handlingAmount')}
          hint={handlingFormula}
          amount={format.currency(statement.handlingAmountVnd)}
        />
      ) : null}

      {statement.commissionAmountVnd !== undefined && statement.commissionAmountVnd > 0 ? (
        <BreakdownRow label={t('payroll.breakdown.commissionAmount')} amount={format.currency(statement.commissionAmountVnd)} />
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
  )
}

/** Khung "Chi tiết thu nhập" dùng chung: tiêu đề, các dòng khoản (`BreakdownRow`), đường kẻ và dòng Tổng thực nhận. */
export function PayrollBreakdownShell({ totalVnd, children }: { readonly totalVnd: number; readonly children: ReactNode }) {
  const styles = useStyles()
  const t = useT()
  const format = useFormat()
  return (
    <Card>
      <AppText variant="heading" accessibilityRole="header">
        {t('payroll.breakdown.title')}
      </AppText>

      <View style={styles.rows}>{children}</View>

      <View style={styles.totalRow}>
        <AppText variant="label">{t('payroll.breakdown.total')}</AppText>
        <AppText variant="heading" style={styles.tabular}>
          {format.currency(totalVnd)}
        </AppText>
      </View>
    </Card>
  )
}

/**
 * Một dòng khoản thu nhập: tên khoản và công thức bên trái, số tiền bên phải, cùng màu chữ. `tone` chỉ dùng khi chữ bên phải là một
 * trạng thái hay một khoản trừ ("Đạt chỉ tiêu", tiền phạt) — màu đi kèm chữ, không thay chữ.
 */
export function BreakdownRow({
  label,
  hint,
  amount,
  tone,
}: {
  readonly label: string
  readonly hint?: string
  readonly amount?: string
  readonly tone?: 'success' | 'danger'
}) {
  const { colors, badgeTones } = useTheme()
  const styles = useStyles()
  return (
    <View style={styles.row}>
      <View style={styles.rowLeft}>
        <AppText>{label}</AppText>
        {hint === undefined ? null : <AppText color={colors.text3}>{hint}</AppText>}
      </View>
      {amount === undefined ? null : (
        <AppText variant="label" color={tone === undefined ? colors.text : badgeTones[tone].fg} style={styles.rowAmount}>
          {amount}
        </AppText>
      )}
    </View>
  )
}

const useStyles = createStyles(({ colors }) => ({
  rows: {
    gap: space[3],
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: space[3],
  },
  rowLeft: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  rowAmount: {
    textAlign: 'right',
    flexShrink: 0,
    fontVariant: ['tabular-nums'],
  },
  totalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: space[2],
    paddingTop: space[3],
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  tabular: {
    fontVariant: ['tabular-nums'],
  },
}))
