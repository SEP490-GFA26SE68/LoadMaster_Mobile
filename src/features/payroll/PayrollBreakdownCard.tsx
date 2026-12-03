import { createContext, useContext, type ReactNode } from 'react'
import { View } from 'react-native'

import { Amount } from '@/components/Amount'
import { AppText } from '@/components/AppText'
import { Card } from '@/components/Card'
import { ShareBar, ShareSwatch, useShareColors } from '@/components/ShareBar'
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
  // Các khoản cộng theo đúng thứ tự dòng: thanh tỷ trọng và ô màu đầu dòng dùng chung một màu cho mỗi khoản
  const parts = [statement.baseSalaryVnd, statement.kgAmountVnd, statement.kpiBonusVnd, statement.handlingAmountVnd, statement.commissionAmountVnd]
  const swatches = useShareColors(parts)
  const shares = parts.map((value, index) => ({ value, color: swatches[index] }))
  const [baseColor, kgColor, bonusColor, handlingColor, commissionColor] = swatches

  return (
    <PayrollBreakdownShell totalVnd={statement.totalSalaryVnd} shares={shares}>
      <BreakdownRow
        label={t('payroll.breakdown.baseSalary')}
        hint={statement.baseSalaryVnd === 0 ? t('payroll.breakdown.baseSalaryInactiveHint') : undefined}
        amount={format.currency(statement.baseSalaryVnd)}
        swatch={baseColor}
      />
      <BreakdownRow label={t('payroll.breakdown.kgAmount')} hint={kgFormula} amount={format.currency(statement.kgAmountVnd)} swatch={kgColor} />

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
        <BreakdownRow label={t('payroll.breakdown.kpiBonus')} amount={format.currency(statement.kpiBonusVnd)} swatch={bonusColor} />
      ) : null}

      {statement.handlingAmountVnd !== undefined && statement.handlingAmountVnd > 0 ? (
        <BreakdownRow
          label={t('payroll.breakdown.handlingAmount')}
          hint={handlingFormula}
          amount={format.currency(statement.handlingAmountVnd)}
          swatch={handlingColor}
        />
      ) : null}

      {statement.commissionAmountVnd !== undefined && statement.commissionAmountVnd > 0 ? (
        <BreakdownRow label={t('payroll.breakdown.commissionAmount')} amount={format.currency(statement.commissionAmountVnd)} swatch={commissionColor} />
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

/** Khung đang vẽ thanh tỷ trọng: mọi dòng chừa cột ô màu để tên khoản thẳng một mép, kể cả dòng không có trên thanh. */
const SwatchColumn = createContext(false)

type BreakdownShellProps = {
  readonly totalVnd: number
  /** Các khoản cộng theo thứ tự dòng, kèm màu (`useShareColors`): vẽ thanh tỷ trọng dưới tiêu đề khi có từ hai khoản dương. */
  readonly shares?: readonly { readonly value: number | undefined; readonly color: string | undefined }[]
  readonly children: ReactNode
}

/**
 * Khung "Chi tiết thu nhập" dùng chung: tiêu đề, thanh tỷ trọng các khoản cộng (khi có), các dòng khoản (`BreakdownRow`, khoản cộng có ô
 * màu khớp thanh), đường kẻ và dòng Tổng thực nhận. Khoản trừ không nằm trên thanh.
 */
export function PayrollBreakdownShell({ totalVnd, shares, children }: BreakdownShellProps) {
  const styles = useStyles()
  const t = useT()
  const format = useFormat()
  const barDrawn = (shares ?? []).filter((part) => part.value !== undefined && part.value > 0 && part.color !== undefined).length >= 2
  return (
    <Card>
      <AppText variant="heading" accessibilityRole="header">
        {t('payroll.breakdown.title')}
      </AppText>

      {shares === undefined ? null : <ShareBar parts={shares} />}

      <SwatchColumn.Provider value={barDrawn}>
        <View style={styles.rows}>{children}</View>
      </SwatchColumn.Provider>

      <View style={styles.totalRow}>
        <AppText variant="label">{t('payroll.breakdown.total')}</AppText>
        <Amount value={format.currency(totalVnd)} variant="title" />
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
  swatch,
}: {
  readonly label: string
  readonly hint?: string
  readonly amount?: string
  readonly tone?: 'success' | 'danger'
  /** Màu của khoản trên thanh tỷ trọng; vắng là khoản không nằm trên thanh. */
  readonly swatch?: string
}) {
  const { colors, badgeTones } = useTheme()
  const styles = useStyles()
  const swatchColumn = useContext(SwatchColumn)
  return (
    <View style={styles.row}>
      {!swatchColumn ? null : swatch === undefined ? <View style={styles.swatchSpace} /> : <ShareSwatch color={swatch} />}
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
  swatchSpace: {
    width: 12,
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
}))
