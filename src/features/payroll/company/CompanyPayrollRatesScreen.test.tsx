import { fireEvent, screen, waitFor } from '@testing-library/react-native'

import { getMockDb, resetMockDb } from '@/data/mock-db'
import { createMockAuth } from '@/features/auth/auth-mock'
import { SEED_PASSWORD } from '@/lib/mock-db'
import { resetNativeMocks, router } from '@/test/native-mocks'
import { clearStored, renderApp } from '@/test/render'
import { TOUCH } from '@/theme/tokens'

import { currentPayrollPeriod, payrollPeriodParts, shiftPayrollPeriod } from '../payroll-period'
import { calculateWarehousePayroll, listWarehousePayrollRates, lockWarehousePayroll, saveWarehousePayrollRate } from './company-warehouse-payroll-api'
import { CompanyPayrollRatesScreen } from './CompanyPayrollRatesScreen'

const current = currentPayrollPeriod()
const next = shiftPayrollPeriod(current, 1)
const first = shiftPayrollPeriod(current, -6)

const BASE = 'Lương cứng mỗi nhân viên kho (đ)'
const PER_KG = 'Tiền mỗi kg đã xếp (đ)'
const TARGET = 'Chỉ tiêu KPI (kg đã xếp/tháng)'
const BONUS = 'Tiền thưởng KPI (đ)'

function label(period: typeof current) {
  const { month, year } = payrollPeriodParts(period)
  return `Tháng ${month}/${year}`
}

async function open(email = 'quanly@loadmaster.vn') {
  await getMockDb().authenticate(email, SEED_PASSWORD)
  await renderApp(<CompanyPayrollRatesScreen group="warehouse" />, { auth: createMockAuth() })
  expect(await screen.findByRole('header', { name: 'Mức lương nhân viên kho' })).toBeOnTheScreen()
  await screen.findByRole('button', { name: 'Đặt mức lương' })
}

const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }))
const type = (name: string, value: string) => fireEvent.changeText(screen.getByLabelText(name), value)
const valueOf = (name: string) => screen.getByLabelText(name).props.value as string

async function openSheet(button = 'Đặt mức lương') {
  await press(button)
  await screen.findByLabelText(BASE)
}

async function expectSaved(period: typeof current) {
  expect(await screen.findByText(`Đã lưu mức lương áp dụng từ ${label(period)}.`)).toBeOnTheScreen()
  await waitFor(() => expect(screen.queryByLabelText(BASE)).toBeNull())
}

describe('màn mức lương nhân viên kho của quản lý công ty', () => {
  beforeEach(() => {
    resetMockDb()
    clearStored()
    resetNativeMocks()
  })

  test('danh sách phiên bản đọc đủ lương cứng, tiền mỗi kg và KPI', async () => {
    await open()
    expect(await screen.findByText(`Từ ${label(first)}`)).toBeOnTheScreen()
    expect(screen.getByText('Đang áp dụng')).toBeOnTheScreen()
    expect(screen.getByText(/^7\.000\.000/)).toBeOnTheScreen()
    expect(screen.getByText(/^50.*\/kg$/)).toBeOnTheScreen()
    expect(screen.getByText(/^20\.000.* → thưởng 500\.000/)).toBeOnTheScreen()
    for (const name of ['Đặt mức lương', `Sửa phiên bản ${label(first)}`]) {
      expect(screen.getByRole('button', { name })).toHaveStyle({ minHeight: TOUCH })
    }
  })

  test('tờ mở với số của phiên bản mới nhất, hiệu lực từ tháng sau; đọc lại số vừa gõ', async () => {
    await open()
    await openSheet()
    expect(screen.getByText(`Áp dụng từ ${label(next)}`)).toBeOnTheScreen()
    expect(screen.getByText('Mức lương mới áp dụng từ tháng sau. Các tháng trước giữ mức cũ.')).toBeOnTheScreen()
    expect([BASE, PER_KG, TARGET, BONUS].map(valueOf)).toEqual(['7000000', '50', '20000', '500000'])
    await type(BASE, '7 250 000')
    expect(await screen.findByText(/^7\.250\.000/)).toBeOnTheScreen()
  })

  test('lưu phiên bản mới cho tháng sau, phiên bản cũ giữ nguyên', async () => {
    await open()
    await openSheet()
    await type(BASE, '7500000')
    await type(PER_KG, '55,5')
    await press('Lưu mức lương')
    await expectSaved(next)
    expect(await screen.findByText('Sắp áp dụng')).toBeOnTheScreen()
    expect(await listWarehousePayrollRates()).toMatchObject([
      { period: next, baseSalaryVnd: 7_500_000, rateVndPerKg: 55.5, kpiTargetKg: 20_000, kpiBonusVnd: 500_000 },
      { period: first, baseSalaryVnd: 7_000_000, rateVndPerKg: 50 },
    ])

    await openSheet()
    expect(screen.getByText(`Đã có phiên bản từ ${label(next)}: lưu là thay phiên bản đó.`)).toBeOnTheScreen()
    expect(valueOf(BASE)).toBe('7500000')
  })

  test('số sai được nói ngay dưới ô và không lưu gì; bỏ chỉ tiêu là không dùng KPI', async () => {
    await open()
    await openSheet()
    await type(BASE, '7.000.000')
    await type(BONUS, '')
    await press('Lưu mức lương')
    expect(await screen.findByText(/^Nhập số tiền không âm/)).toBeOnTheScreen()
    expect(await listWarehousePayrollRates()).toHaveLength(1)

    await type(BASE, '7000000')
    await press('Lưu mức lương')
    expect(await screen.findByText('Đã nhập chỉ tiêu KPI thì phải nhập tiền thưởng.')).toBeOnTheScreen()
    expect(await listWarehousePayrollRates()).toHaveLength(1)

    await type(TARGET, '')
    await press('Lưu mức lương')
    await expectSaved(next)
    expect((await listWarehousePayrollRates())[0]).toMatchObject({ period: next, kpiTargetKg: null, kpiBonusVnd: null })
    expect(await screen.findByText('Không dùng KPI')).toBeOnTheScreen()
  })

  test('sửa phiên bản của tháng chưa chốt thay đúng phiên bản đó', async () => {
    await open()
    await openSheet(`Sửa phiên bản ${label(first)}`)
    expect(screen.getByText(`Áp dụng từ ${label(first)}`)).toBeOnTheScreen()
    await type(BASE, '7100000')
    await press('Lưu mức lương')
    await expectSaved(first)
    expect(await listWarehousePayrollRates()).toMatchObject([{ period: first, baseSalaryVnd: 7_100_000 }])
  })

  test('phiên bản của tháng đã chốt không sửa được, kèm lý do', async () => {
    await getMockDb().authenticate('quanly@phuongnam.vn', SEED_PASSWORD)
    await saveWarehousePayrollRate({ period: current, baseSalaryVnd: 6_500_000, rateVndPerKg: 40, kpiTargetKg: null, kpiBonusVnd: null })
    await calculateWarehousePayroll(current)
    await lockWarehousePayroll(current)
    await open('quanly@phuongnam.vn')
    expect(await screen.findByText('Bảng lương tháng này đã chốt nên phiên bản không sửa được.')).toBeOnTheScreen()
    expect(screen.queryByRole('button', { name: /^Sửa phiên bản/ })).toBeNull()
  })

  test('công ty chưa có mức nào: áp dụng ngay tháng này, ô trống', async () => {
    await open('quanly@phuongnam.vn')
    expect(await screen.findByText('Công ty chưa có mức lương nhân viên kho.')).toBeOnTheScreen()
    await openSheet()
    expect(screen.getByText(`Áp dụng từ ${label(current)}`)).toBeOnTheScreen()
    expect(screen.getByText('Công ty chưa có mức lương nào nên mức này áp dụng ngay từ tháng này.')).toBeOnTheScreen()
    expect([BASE, PER_KG, TARGET, BONUS].map(valueOf)).toEqual(['', '', '', ''])
    await type(BASE, '6500000')
    await type(PER_KG, '40')
    await press('Lưu mức lương')
    await expectSaved(current)
    expect(await screen.findByText('Đang áp dụng')).toBeOnTheScreen()
    expect(screen.queryByText('Công ty chưa có mức lương nhân viên kho.')).toBeNull()
  })

  test('nguồn dữ liệu từ chối: tờ giữ nguyên số đang nhập, không báo đã lưu', async () => {
    await open()
    await openSheet(`Sửa phiên bản ${label(first)}`)
    await type(BASE, '7500000')
    await calculateWarehousePayroll(first)
    await lockWarehousePayroll(first)
    await press('Lưu mức lương')
    expect(await screen.findByText('Bảng lương đã chốt nên không thể thay đổi hoặc tính lại.')).toBeOnTheScreen()
    expect(valueOf(BASE)).toBe('7500000')
    expect(screen.queryByText(/^Đã lưu mức lương/)).toBeNull()
  })

  test('nút quay lại về bảng lương', async () => {
    await open()
    await press('Quay lại')
    expect(router.back).toHaveBeenCalled()
  })
})
