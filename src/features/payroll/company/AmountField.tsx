import { TextField } from '@/components/TextField'
import { useFormat, useT } from '@/lib/i18n'

import { isRateFormError, parseAmount, parseWeightKg } from './rate-form'

type AmountFieldProps = {
  readonly label: string
  readonly value: string
  /** Mã lỗi của `rate-form`; mã lạ thì không hiện câu nào. */
  readonly error: string | undefined
  readonly unit?: 'vnd' | 'kg'
  /** Gợi ý khi ô chưa có số đọc được. */
  readonly hint?: string
  readonly editable?: boolean
  readonly onChangeText: (text: string) => void
  readonly onBlur: () => void
}

/** Ô số tiền hay khối lượng: dưới ô đọc lại số vừa gõ kèm nhóm nghìn và đơn vị, để thấy ngay thừa hay thiếu một chữ số 0. */
export function AmountField({ label, value, error, unit = 'vnd', hint, editable, onChangeText, onBlur }: AmountFieldProps) {
  const t = useT()
  const format = useFormat()
  const amount = unit === 'vnd' ? parseAmount(value) : parseWeightKg(value)
  const readback = amount === null ? hint : unit === 'vnd' ? format.currency(amount) : format.weight(amount)
  return (
    <TextField
      label={label}
      value={value}
      onChangeText={onChangeText}
      onBlur={onBlur}
      keyboardType="decimal-pad"
      autoCorrect={false}
      error={isRateFormError(error) ? t(`payroll.company.errors.${error}`) : undefined}
      {...(readback === undefined ? {} : { hint: readback })}
      {...(editable === undefined ? {} : { editable })}
    />
  )
}
