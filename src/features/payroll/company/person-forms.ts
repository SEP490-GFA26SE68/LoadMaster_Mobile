import { z } from 'zod'

import { parseDays, type RateFormError } from './rate-form'

/** Lý do phạt dài nhất mà máy chủ nhận. */
export const PENALTY_NOTE_MAX = 200

const GROUPED = /^\d{1,3}(\.\d{3})+$/

/** Số nguyên đồng; dấu chấm ngăn hàng nghìn ("300.000") và khoảng trắng được bỏ qua. `null`: không phải số nguyên đồng. */
export function parseDong(text: string): number | null {
  const plain = text.replace(/\s/g, '')
  const digits = GROUPED.test(plain) ? plain.replaceAll('.', '') : plain
  return /^\d+$/.test(digits) ? Number(digits) : null
}

/** Tiền phạt của một tài xế: 0 là bỏ phạt (không gửi lý do), lớn hơn 0 thì phải có lý do. */
export const penaltySchema = z.object({ amount: z.string(), note: z.string() }).transform((value, ctx) => {
  const refuse = (path: 'amount' | 'note', message: RateFormError) => {
    ctx.addIssue({ code: 'custom', path: [path], message })
    return z.NEVER
  }
  if (value.amount.trim() === '') return refuse('amount', 'penaltyRequired')
  const penaltyVnd = parseDong(value.amount)
  if (penaltyVnd === null) return refuse('amount', 'penaltyInvalid')
  if (String(penaltyVnd).length > 13) return refuse('amount', 'penaltyTooLarge')
  const note = value.note.trim()
  if (note.length > PENALTY_NOTE_MAX) return refuse('note', 'noteTooLong')
  if (penaltyVnd > 0 && note === '') return refuse('note', 'noteRequired')
  return { penaltyVnd, note: penaltyVnd > 0 ? note : null }
})

export type PenaltyFormInput = z.input<typeof penaltySchema>
export type PenaltyFormValues = z.output<typeof penaltySchema>

export const KPI_RESULTS = ['achieved', 'notAchieved'] as const
export type KpiResult = (typeof KPI_RESULTS)[number]

type DispatcherLineLimits = {
  /** Số ngày của tháng đang chấm. */
  readonly maxDays: number
  /** Tiền KPI khi đạt của kỳ; 0 là mức lương chưa có. */
  readonly kpiBonusVnd: number
}

/** Số ngày tăng ca và kết quả KPI của một điều phối viên trong kỳ. */
export const dispatcherLineSchema = ({ maxDays, kpiBonusVnd }: DispatcherLineLimits) =>
  z.object({ overtimeDays: z.string(), kpi: z.enum(KPI_RESULTS) }).transform((value, ctx) => {
    const issue = (path: 'overtimeDays' | 'kpi', message: RateFormError) => ctx.addIssue({ code: 'custom', path: [path], message })
    const overtimeDays = parseDays(value.overtimeDays)
    const achieved = value.kpi === 'achieved'
    const daysOk = overtimeDays !== null && overtimeDays <= maxDays
    const kpiOk = !achieved || kpiBonusVnd > 0
    if (!daysOk) issue('overtimeDays', 'overtimeDaysInvalid')
    if (!kpiOk) issue('kpi', 'kpiBonusMissing')
    return daysOk && kpiOk ? { overtimeDays, kpiAmountVnd: achieved ? Math.round(kpiBonusVnd) : 0 } : z.NEVER
  })

export type DispatcherLineFormInput = z.input<ReturnType<typeof dispatcherLineSchema>>
export type DispatcherLineFormValues = z.output<ReturnType<typeof dispatcherLineSchema>>
