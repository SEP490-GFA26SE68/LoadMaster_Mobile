import { baseSalarySchema, earliestRatePeriod, parseAmount, rateDefaults, rateSchema } from './rate-form'

const filled = { baseSalary: '7000000', ratePerKg: '50', kpiTarget: '', kpiBonus: '' }

function issues(value: Partial<typeof filled>) {
  const result = rateSchema.safeParse({ ...filled, ...value })
  return result.success ? {} : Object.fromEntries(result.error.issues.map((issue) => [issue.path.join('.'), issue.message]))
}

describe('số tiền gõ trên điện thoại', () => {
  test.each([
    ['7000000', 7_000_000],
    ['7 000 000', 7_000_000],
    ['45,5', 45.5],
    ['45.25', 45.25],
    ['0', 0],
  ])('%s đọc là %d', (text, expected) => {
    expect(parseAmount(text)).toBe(expected)
  })

  test.each(['', 'abc', '-1', '7.000', '1,2,3', '12.345', '1e6', '12345678901234'])('%s không phải số tiền hợp lệ', (text) => {
    expect(parseAmount(text)).toBeNull()
  })
})

describe('form mức lương', () => {
  test('không dùng KPI: hai ô KPI để trống thành null', () => {
    expect(rateSchema.parse(filled)).toEqual({ baseSalaryVnd: 7_000_000, rateVndPerKg: 50, kpiTargetKg: null, kpiBonusVnd: null })
  })

  test('có KPI: đọc đủ bốn số', () => {
    expect(rateSchema.parse({ ...filled, kpiTarget: '20000', kpiBonus: '500000' })).toEqual({
      baseSalaryVnd: 7_000_000,
      rateVndPerKg: 50,
      kpiTargetKg: 20_000,
      kpiBonusVnd: 500_000,
    })
  })

  test('để trống chỉ tiêu thì tiền thưởng đã gõ không được gửi đi', () => {
    expect(rateSchema.parse({ ...filled, kpiBonus: '500000' })).toMatchObject({ kpiTargetKg: null, kpiBonusVnd: null })
  })

  test('tiền sai là lỗi ở đúng ô', () => {
    expect(issues({ baseSalary: '', ratePerKg: '7.000' })).toEqual({ baseSalary: 'amountInvalid', ratePerKg: 'amountInvalid' })
  })

  test('chỉ tiêu KPI phải lớn hơn 0', () => {
    expect(issues({ kpiTarget: '0', kpiBonus: '1000' })).toEqual({ kpiTarget: 'targetInvalid' })
    expect(issues({ kpiTarget: 'x', kpiBonus: '1000' })).toEqual({ kpiTarget: 'targetInvalid' })
  })

  test('có chỉ tiêu thì tiền thưởng bắt buộc và phải từ 1 đồng', () => {
    expect(issues({ kpiTarget: '20000' })).toEqual({ kpiBonus: 'bonusRequired' })
    expect(issues({ kpiTarget: '20000', kpiBonus: '0,4' })).toEqual({ kpiBonus: 'bonusInvalid' })
  })
})

test('lương cứng riêng chỉ cần một số tiền hợp lệ', () => {
  expect(baseSalarySchema.parse({ baseSalary: '8000000' })).toEqual({ baseSalaryVnd: 8_000_000 })
  expect(baseSalarySchema.safeParse({ baseSalary: 'tám triệu' }).success).toBe(false)
})

test('tháng áp dụng sớm nhất: công ty chưa có mức lương là tháng này, có rồi là tháng sau', () => {
  expect(earliestRatePeriod([], '2026-11')).toBe('2026-11')
  const rate = { id: '1', period: '2026-05', baseSalaryVnd: 1, rateVndPerKg: 1, kpiTargetKg: null, kpiBonusVnd: null, periodStatus: null } as const
  expect(earliestRatePeriod([rate], '2026-12')).toBe('2027-01')
})

test('form mở với số của phiên bản đang dùng; chưa có thì trống', () => {
  expect(rateDefaults(undefined)).toEqual({ baseSalary: '', ratePerKg: '', kpiTarget: '', kpiBonus: '' })
  expect(
    rateDefaults({ id: '1', period: '2026-05', baseSalaryVnd: 7_000_000, rateVndPerKg: 45.5, kpiTargetKg: 20_000, kpiBonusVnd: null, periodStatus: null }),
  ).toEqual({ baseSalary: '7000000', ratePerKg: '45.5', kpiTarget: '20000', kpiBonus: '' })
})
