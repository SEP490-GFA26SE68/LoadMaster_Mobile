import { dispatcherLineSchema, penaltySchema } from './person-forms'

type Parsed = { readonly success: boolean; readonly error?: { readonly issues: readonly { readonly path: readonly PropertyKey[]; readonly message: string }[] } }

const issues = (result: Parsed) => Object.fromEntries((result.error?.issues ?? []).map((issue) => [issue.path.join('.'), issue.message]))

describe('tiền phạt', () => {
  test.each([
    ['300000', 300_000],
    ['300.000', 300_000],
    ['1 200 000', 1_200_000],
  ])('"%s" đọc là %d đồng kèm lý do đã cắt khoảng trắng', (amount, penaltyVnd) => {
    expect(penaltySchema.parse({ amount, note: ' Giao trễ ' })).toEqual({ penaltyVnd, note: 'Giao trễ' })
  })

  test('nhập 0 là bỏ phạt, lý do không gửi đi', () => {
    expect(penaltySchema.parse({ amount: '0', note: 'Giao trễ' })).toEqual({ penaltyVnd: 0, note: null })
  })

  test.each([
    ['', 'penaltyRequired'],
    ['abc', 'penaltyInvalid'],
    ['-1', 'penaltyInvalid'],
    ['1,5', 'penaltyInvalid'],
    ['12345678901234', 'penaltyTooLarge'],
  ])('"%s" là lỗi %s', (amount, message) => {
    expect(issues(penaltySchema.safeParse({ amount, note: 'Giao trễ' }))).toEqual({ amount: message })
  })

  test('có tiền phạt thì phải có lý do, tối đa 200 ký tự', () => {
    expect(issues(penaltySchema.safeParse({ amount: '1000', note: '  ' }))).toEqual({ note: 'noteRequired' })
    expect(issues(penaltySchema.safeParse({ amount: '1000', note: 'a'.repeat(201) }))).toEqual({ note: 'noteTooLong' })
    expect(penaltySchema.safeParse({ amount: '1000', note: 'a'.repeat(200) }).success).toBe(true)
  })
})

describe('tăng ca và KPI của một điều phối viên', () => {
  const schema = dispatcherLineSchema({ maxDays: 30, kpiBonusVnd: 1_000_000 })

  test('Đạt nhận số tiền KPI của kỳ, Không đạt là 0', () => {
    expect(schema.parse({ overtimeDays: '6', kpi: 'achieved' })).toEqual({ overtimeDays: 6, kpiAmountVnd: 1_000_000 })
    expect(schema.parse({ overtimeDays: '0', kpi: 'notAchieved' })).toEqual({ overtimeDays: 0, kpiAmountVnd: 0 })
  })

  test.each(['', '31', '2,5', '-1'])('số ngày "%s" bị từ chối trong tháng 30 ngày', (overtimeDays) => {
    expect(issues(schema.safeParse({ overtimeDays, kpi: 'notAchieved' }))).toEqual({ overtimeDays: 'overtimeDaysInvalid' })
  })

  test('mức lương chưa có tiền KPI thì không chọn Đạt được', () => {
    const noBonus = dispatcherLineSchema({ maxDays: 30, kpiBonusVnd: 0 })
    expect(issues(noBonus.safeParse({ overtimeDays: '6', kpi: 'achieved' }))).toEqual({ kpi: 'kpiBonusMissing' })
    expect(noBonus.safeParse({ overtimeDays: '6', kpi: 'notAchieved' }).success).toBe(true)
  })
})
