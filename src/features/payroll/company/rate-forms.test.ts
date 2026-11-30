import { RATE_FORMS } from './rate-forms'

const driver = {
  baseSalary: '8000000',
  ratePerKg: '3000',
  commission: '15,25',
  handlingFee: '0',
  handlingDriver: '50',
  kpiTarget: '',
  kpiBonus: '',
}

const dispatcher = { baseSalary: '9000000', overtimeRate: '60000', overtimeHours: '2,5', overtimeDays: '4', kpiAmount: '1000000' }

function issues(group: 'driver' | 'dispatcher', value: Record<string, string>) {
  const result = RATE_FORMS[group].schema.safeParse(value)
  return result.success ? {} : Object.fromEntries(result.error.issues.map((issue) => [issue.path.join('.'), issue.message]))
}

describe('form mức lương tài xế', () => {
  test('đọc đủ các số, không dùng KPI thì hai ô KPI thành null', () => {
    expect(RATE_FORMS.driver.schema.parse(driver)).toEqual({
      group: 'driver',
      rate: {
        baseSalaryVnd: 8_000_000,
        rateVndPerKg: 3_000,
        commissionPercent: 15.25,
        handlingFeeVndPerKg: 0,
        handlingDriverPercent: 50,
        kpiTargetKg: null,
        kpiBonusVnd: null,
      },
    })
  })

  test('có chỉ tiêu KPI thì tiền thưởng bắt buộc', () => {
    expect(issues('driver', { ...driver, kpiTarget: '20000' })).toEqual({ kpiBonus: 'bonusRequired' })
    expect(RATE_FORMS.driver.schema.parse({ ...driver, kpiTarget: '20000', kpiBonus: '500000' })).toMatchObject({
      rate: { kpiTargetKg: 20_000, kpiBonusVnd: 500_000 },
    })
  })

  test.each(['', '100,01', '-1', '15,255', 'x'])('phần trăm "%s" bị từ chối ở đúng ô', (text) => {
    expect(issues('driver', { ...driver, commission: text, handlingDriver: text })).toEqual({ commission: 'percentInvalid', handlingDriver: 'percentInvalid' })
  })

  test('form mở với số của phiên bản đang dùng; chưa có thì phí bốc dỡ là 0', () => {
    expect(
      RATE_FORMS.driver.defaults({
        group: 'driver',
        id: '1',
        period: '2026-05',
        baseSalaryVnd: 8_000_000,
        rateVndPerKg: 3_000,
        commissionPercent: 15.25,
        handlingFeeVndPerKg: 100,
        handlingDriverPercent: 50,
        kpiTargetKg: 20_000,
        kpiBonusVnd: 500_000,
        periodStatus: null,
      }),
    ).toEqual({ ...driver, commission: '15.25', handlingFee: '100', kpiTarget: '20000', kpiBonus: '500000' })
    expect(RATE_FORMS.driver.defaults(undefined)).toMatchObject({ baseSalary: '', commission: '', handlingFee: '0', handlingDriver: '0', kpiTarget: '' })
  })
})

describe('form mức lương điều phối', () => {
  test('đọc đủ năm số', () => {
    expect(RATE_FORMS.dispatcher.schema.parse(dispatcher)).toEqual({
      group: 'dispatcher',
      rate: { baseSalaryVnd: 9_000_000, overtimeVndPerHour: 60_000, overtimeHoursPerDay: 2.5, overtimeDaysPerMonth: 4, kpiAmountVnd: 1_000_000 },
    })
  })

  test('giờ tối đa 24, ngày là số nguyên tối đa 31', () => {
    expect(issues('dispatcher', { ...dispatcher, overtimeHours: '24,5', overtimeDays: '32' })).toEqual({ overtimeHours: 'hoursInvalid', overtimeDays: 'daysInvalid' })
    expect(issues('dispatcher', { ...dispatcher, overtimeHours: '', overtimeDays: '2,5' })).toEqual({ overtimeHours: 'hoursInvalid', overtimeDays: 'daysInvalid' })
    expect(issues('dispatcher', { ...dispatcher, overtimeHours: '24', overtimeDays: '31' })).toEqual({})
  })

  test('mức của nhóm khác không điền vào form điều phối', () => {
    expect(RATE_FORMS.dispatcher.defaults(undefined)).toEqual({ baseSalary: '', overtimeRate: '', overtimeHours: '', overtimeDays: '', kpiAmount: '' })
  })
})

test('form kho gửi kèm tên nhóm', () => {
  expect(RATE_FORMS.warehouse.schema.parse({ baseSalary: '7000000', ratePerKg: '50', kpiTarget: '', kpiBonus: '' })).toEqual({
    group: 'warehouse',
    rate: { baseSalaryVnd: 7_000_000, rateVndPerKg: 50, kpiTargetKg: null, kpiBonusVnd: null },
  })
})
