import { TextField } from '@/components/TextField'
import { useFormat, useT } from '@/lib/i18n'

import { AMOUNT_UNITS, type AmountUnit } from './amount-units'
import { isRateFormError } from './rate-form'

type AmountFieldProps = {
  readonly label: string
  readonly value: string
  /** Mã lỗi của `rate-form`; mã lạ thì không hiện câu nào. */
  readonly error: string | undefined
  readonly unit?: AmountUnit
  /** Gợi ý khi ô chưa có số đọc được. */
  readonly hint?: string
  readonly editable?: boolean
  readonly onChangeText: (text: string) => void
  readonly onBlur: () => void
}

/** Ô một con số: dưới ô đọc lại số vừa gõ kèm nhóm nghìn và đơn vị, để thấy ngay thừa hay thiếu một chữ số 0. */
export function AmountField({ label, value, error, unit = 'vnd', hint, editable, onChangeText, onBlur }: AmountFieldProps) {
  const t = useT()
  const format = useFormat()
  const { parse, readback } = AMOUNT_UNITS[unit]
  const amount = parse(value)
  const below = amount === null ? hint : readback(amount, format, t)
  return (
    <TextField
      label={label}
      value={value}
      onChangeText={onChangeText}
      onBlur={onBlur}
      keyboardType="decimal-pad"
      autoCorrect={false}
      error={isRateFormError(error) ? t(`payroll.company.errors.${error}`) : undefined}
      {...(below === undefined ? {} : { hint: below })}
      {...(editable === undefined ? {} : { editable })}
    />
  )
}
