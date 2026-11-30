import { fireEvent, screen, waitFor } from '@testing-library/react-native'

import { getMockDb, resetMockDb } from '@/data/mock-db'
import { createMockAuth } from '@/features/auth/auth-mock'
import { SEED_PASSWORD } from '@/lib/mock-db'
import { resetNativeMocks } from '@/test/native-mocks'
import { clearStored, renderApp } from '@/test/render'

import { currentPayrollPeriod, payrollPeriodParts, shiftPayrollPeriod } from '../payroll-period'
import { calculateDispatcherPayroll, listDispatcherPayrollRates, lockDispatcherPayroll } from './company-dispatcher-payroll-api'
import { calculateDriverPayroll, listDriverPayrollRates, lockDriverPayroll } from './company-driver-payroll-api'
import { CompanyPayrollRatesScreen } from './CompanyPayrollRatesScreen'

const current = currentPayrollPeriod()
const next = shiftPayrollPeriod(current, 1)
const first = shiftPayrollPeriod(current, -6)

const LOCKED_VERSION = 'Bảng lương tháng này đã chốt nên phiên bản không sửa được.'

const DRIVER = {
  base: 'Lương cứng mỗi tài xế (đ)',
  perKg: 'Cước theo khối lượng (đ/kg)',
  commission: 'Hoa hồng tài xế trên cước (%)',
  fee: 'Phí bốc dỡ (đ/kg)',
  share: 'Tài xế hưởng phí bốc dỡ (%)',
  target: 'Chỉ tiêu KPI (kg/tháng)',
  bonus: 'Tiền thưởng KPI (đ)',
}
const DISPATCHER = {
  base: 'Lương cứng mỗi điều phối (đ)',
  rate: 'Tiền mỗi giờ tăng ca (đ)',
  hours: 'Số giờ mỗi ngày tăng ca',
  days: 'Số ngày tăng ca trên tháng',
  kpi: 'Số tiền KPI khi đạt (đ)',
}

function label(period: typeof current) {
  const { month, year } = payrollPeriodParts(period)
  return `Tháng ${month}/${year}`
}

async function open(group: 'driver' | 'dispatcher', email = 'quanly@loadmaster.vn') {
  await getMockDb().authenticate(email, SEED_PASSWORD)
  await renderApp(<CompanyPayrollRatesScreen group={group} />, { auth: createMockAuth() })
  const title = group === 'driver' ? 'Mức lương tài xế' : 'Mức lương điều phối'
  expect(await screen.findByRole('header', { name: title })).toBeOnTheScreen()
  await screen.findByRole('button', { name: 'Đặt mức lương' })
}

const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }))
const type = (name: string, value: string) => fireEvent.changeText(screen.getByLabelText(name), value)
const valueOf = (name: string) => screen.getByLabelText(name).props.value as string

async function openSheet(field: string, button = 'Đặt mức lương') {
  await press(button)
  await screen.findByLabelText(field)
}

async function expectSaved(period: typeof current, field: string) {
  expect(await screen.findByText(`Đã lưu mức lương áp dụng từ ${label(period)}.`)).toBeOnTheScreen()
  await waitFor(() => expect(screen.queryByLabelText(field)).toBeNull())
}

describe('màn mức lương của quản lý công ty — tài xế và điều phối', () => {
  beforeEach(() => {
    resetMockDb()
    clearStored()
    resetNativeMocks()
  })

  test('tài xế: phiên bản đang áp dụng đọc đủ cước, hoa hồng; tờ điền sẵn số của phiên bản đó', async () => {
    await open('driver')
    expect(await screen.findByText(`Từ ${label(first)}`)).toBeOnTheScreen()
    expect(screen.getByText('Đang áp dụng')).toBeOnTheScreen()
    expect(screen.getByText(/^4\.000.*\/kg$/)).toBeOnTheScreen()
    expect(screen.getByText('15%')).toBeOnTheScreen()
    expect(screen.getByText('Không dùng KPI')).toBeOnTheScreen()
    await openSheet(DRIVER.base)
    expect(screen.getByText(`Áp dụng từ ${label(next)}`)).toBeOnTheScreen()
    expect(valueOf(DRIVER.base)).toBe('8000000')
    expect(valueOf(DRIVER.commission)).toBe('15')
  })

  test('tài xế: lưu phiên bản cho tháng sau; phần trăm quá 100 bị chặn ngay dưới ô', async () => {
    await open('driver')
    await openSheet(DRIVER.base)
    await type(DRIVER.commission, '101')
    await press('Lưu mức lương')
    expect(await screen.findByText('Nhập phần trăm từ 0 đến 100, tối đa hai chữ số thập phân.')).toBeOnTheScreen()
    expect(await listDriverPayrollRates()).toHaveLength(1)

    await type(DRIVER.commission, '12,5')
    await type(DRIVER.fee, '100')
    await type(DRIVER.share, '50')
    await type(DRIVER.target, '5000')
    await type(DRIVER.bonus, '400000')
    await press('Lưu mức lương')
    await expectSaved(next, DRIVER.base)
    expect(await listDriverPayrollRates()).toMatchObject([
      {
        period: next,
        baseSalaryVnd: 8_000_000,
        rateVndPerKg: 4_000,
        commissionPercent: 12.5,
        handlingFeeVndPerKg: 100,
        handlingDriverPercent: 50,
        kpiTargetKg: 5_000,
        kpiBonusVnd: 400_000,
      },
      { period: first, commissionPercent: 15 },
    ])
    expect(await screen.findByText('12,5%')).toBeOnTheScreen()
    expect(screen.getByText('Tài xế hưởng 50%')).toBeOnTheScreen()
  })

  test('tài xế: phiên bản của tháng đã chốt không sửa được, kèm lý do', async () => {
    await getMockDb().authenticate('quanly@loadmaster.vn', SEED_PASSWORD)
    await calculateDriverPayroll(first)
    await lockDriverPayroll(first)
    await open('driver')
    expect(await screen.findByText(LOCKED_VERSION)).toBeOnTheScreen()
    expect(screen.queryByRole('button', { name: `Sửa phiên bản ${label(first)}` })).toBeNull()
  })

  test('tài xế: phiên bản một kỳ đã chốt đang dùng thì lưu bị từ chối, tờ giữ nguyên số', async () => {
    await open('driver')
    await openSheet(DRIVER.base, `Sửa phiên bản ${label(first)}`)
    await type(DRIVER.base, '8100000')
    await press('Lưu mức lương')
    expect(await screen.findByText('Bảng lương đã chốt nên không thể thay đổi hoặc tính lại.')).toBeOnTheScreen()
    expect(valueOf(DRIVER.base)).toBe('8100000')
    expect(await listDriverPayrollRates()).toMatchObject([{ period: first, baseSalaryVnd: 8_000_000 }])
  })

  test('điều phối: phiên bản đọc đủ tăng ca và KPI; lưu phiên bản tháng sau', async () => {
    await open('dispatcher')
    expect(await screen.findByText(/^60\.000.*\/giờ$/)).toBeOnTheScreen()
    expect(screen.getByText('2 giờ/ngày × 4 ngày/tháng')).toBeOnTheScreen()
    await openSheet(DISPATCHER.base)
    expect(Object.values(DISPATCHER).map(valueOf)).toEqual(['9000000', '60000', '2', '4', '1000000'])
    await type(DISPATCHER.hours, '25')
    await type(DISPATCHER.days, '40')
    await press('Lưu mức lương')
    expect(await screen.findByText('Nhập số giờ từ 0 đến 24, tối đa hai chữ số thập phân.')).toBeOnTheScreen()
    expect(screen.getByText('Nhập số ngày nguyên từ 0 đến 31.')).toBeOnTheScreen()

    await type(DISPATCHER.hours, '2,5')
    await type(DISPATCHER.days, '6')
    await type(DISPATCHER.kpi, '0')
    await press('Lưu mức lương')
    await expectSaved(next, DISPATCHER.base)
    expect((await listDispatcherPayrollRates())[0]).toMatchObject({
      period: next,
      overtimeHoursPerDay: 2.5,
      overtimeDaysPerMonth: 6,
      kpiAmountVnd: 0,
    })
  })

  test('điều phối: phiên bản của tháng đã chốt vẫn sửa được như web', async () => {
    await getMockDb().authenticate('quanly@loadmaster.vn', SEED_PASSWORD)
    await calculateDispatcherPayroll(first)
    await lockDispatcherPayroll(first)
    await open('dispatcher')
    await screen.findByRole('button', { name: `Sửa phiên bản ${label(first)}` })
    expect(screen.queryByText(LOCKED_VERSION)).toBeNull()
    await openSheet(DISPATCHER.base, `Sửa phiên bản ${label(first)}`)
    await type(DISPATCHER.base, '9100000')
    await press('Lưu mức lương')
    await expectSaved(first, DISPATCHER.base)
    expect(await listDispatcherPayrollRates()).toMatchObject([{ period: first, baseSalaryVnd: 9_100_000 }])
  })

  test.each([
    ['driver', 'Công ty chưa có mức lương tài xế.', DRIVER.base],
    ['dispatcher', 'Công ty chưa có mức lương điều phối.', DISPATCHER.base],
  ] as const)('công ty chưa có mức %s: áp dụng ngay tháng này, ô lương cứng trống', async (group, empty, field) => {
    await open(group, 'quanly@phuongnam.vn')
    expect(await screen.findByText(empty)).toBeOnTheScreen()
    await openSheet(field)
    expect(screen.getByText(`Áp dụng từ ${label(current)}`)).toBeOnTheScreen()
    expect(valueOf(field)).toBe('')
  })
})
