import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm } from 'react-hook-form'
import { StyleSheet } from 'react-native'
import { z } from 'zod'

import { Button } from '@/components/Button'
import { Sheet } from '@/components/Sheet'
import { TextField } from '@/components/TextField'
import { useFormat, useT } from '@/lib/i18n'

import type { DateRange } from '../dashboard-period'
import { MAX_PERIOD_DAYS, parsePeriod, periodDateText, type PeriodInputError } from './period-input'

const isError = (code: string | undefined): code is PeriodInputError => code === 'invalid' || code === 'reversed' || code === 'tooLong'

const schema = z.object({ from: z.string(), to: z.string() }).superRefine((value, ctx) => {
  const parsed = parsePeriod(value.from, value.to)
  if ('range' in parsed) return
  for (const field of ['from', 'to'] as const) {
    const code = parsed.errors[field]
    if (code !== undefined) ctx.addIssue({ code: 'custom', path: [field], message: code })
  }
})
type Values = z.output<typeof schema>

type PeriodSheetProps = {
  /** Kỳ đang xem, điền sẵn vào hai ô. */
  range: DateRange
  open: boolean
  onClose: () => void
  onDone: (range: DateRange) => void
}

/** Kỳ tuỳ chọn của Tổng quan: hai ô ngày gõ tay `dd/MM/yyyy`, lỗi nói ở từng ô. Nơi gọi đổi `key` mỗi lần mở. */
export function PeriodSheet({ range, open, onClose, onDone }: PeriodSheetProps) {
  const t = useT()
  const format = useFormat()
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { from: periodDateText(range.from), to: periodDateText(range.to) },
  })
  const max = format.integer(MAX_PERIOD_DAYS)
  const message = (code: string | undefined) => {
    if (!isError(code)) return undefined
    return code === 'tooLong' ? t('overview.customPeriod.errors.tooLong', { max }) : t(`overview.customPeriod.errors.${code}`)
  }
  const submit = form.handleSubmit(({ from, to }) => {
    const parsed = parsePeriod(from, to)
    if ('range' in parsed) onDone(parsed.range)
  })
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={t('overview.customPeriod.title')}
      description={t('overview.customPeriod.description', { max })}
      footer={
        <>
          <Button variant="secondary" style={styles.flex} onPress={onClose}>
            {t('common.close')}
          </Button>
          <Button style={styles.flex} onPress={() => void submit()}>
            {t('overview.customPeriod.submit')}
          </Button>
        </>
      }>
      {(['from', 'to'] as const).map((name) => (
        <Controller
          key={name}
          control={form.control}
          name={name}
          render={({ field, fieldState }) => (
            <TextField
              label={t(`manager.period.${name}`)}
              hint={t('liveTrip.deadline.dateHint')}
              error={message(fieldState.error?.message)}
              code
              keyboardType="numbers-and-punctuation"
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
            />
          )}
        />
      ))}
    </Sheet>
  )
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
})
