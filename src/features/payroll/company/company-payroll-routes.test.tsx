import { act, cleanup, screen } from '@testing-library/react-native'
import { router } from 'expo-router'
import { renderRouter } from 'expo-router/testing-library'

import { getMockDb, resetMockDb } from '@/data/mock-db'
import { SEED_PASSWORD } from '@/lib/mock-db'
import { clearStored, signInAs } from '@/test/render'
import { WAREHOUSE_EMAIL } from '@/test/warehouse-flow'

import { currentPayrollPeriod, payrollPeriodParts, shiftPayrollPeriod } from '../payroll-period'
import { fetchWarehousePayrollPeriod } from './company-warehouse-payroll-api'
import { COMPANY_PAYROLL_HREF, COMPANY_PAYROLL_RATES_HREF, companyPayrollWorkerHref } from './company-payroll-routes'

// Đi qua router thật và các route của `src/app` (`setup.ts` thay `expo-router` bằng router giả cho các test màn khác).
jest.unmock('expo-router')

const MANAGER_EMAIL = 'quanly@loadmaster.vn'
const locked = shiftPayrollPeriod(currentPayrollPeriod(), -1)

function label(period: typeof locked) {
  const { month, year } = payrollPeriodParts(period)
  return `Tháng ${month}/${year}`
}

async function openApp(url: string) {
  const rendered = renderRouter('src/app', { initialUrl: url })
  await rendered
  return { pathname: () => rendered.getPathname() }
}

async function firstWorkerId() {
  await getMockDb().authenticate(MANAGER_EMAIL, SEED_PASSWORD)
  const period = await fetchWarehousePayrollPeriod(locked)
  const worker = period?.workers[0]
  if (worker === undefined) throw new Error('kỳ đã chốt của dữ liệu mẫu không có nhân viên kho nào')
  return worker.workerId
}

describe('route bảng lương kho của quản lý công ty', () => {
  beforeEach(() => {
    resetMockDb()
    clearStored()
  })

  afterEach(async () => {
    // renderRouter bật đồng hồ giả: gỡ cây trước khi trả đồng hồ thật, không thì hẹn giờ dọn của navigator chạy sang test sau
    await cleanup()
    jest.useRealTimers()
    jest.restoreAllMocks()
  })

  test('quản lý công ty mở được bảng lương, mức lương và phiếu của một nhân viên đúng kỳ', async () => {
    const workerId = await firstWorkerId()
    await signInAs(MANAGER_EMAIL)
    const app = await openApp(COMPANY_PAYROLL_HREF)
    expect(await screen.findByRole('header', { name: 'Bảng lương kho' })).toBeOnTheScreen()

    await act(async () => router.push(COMPANY_PAYROLL_RATES_HREF))
    expect(await screen.findByRole('header', { name: 'Mức lương nhân viên kho' })).toBeOnTheScreen()
    expect(app.pathname()).toBe(COMPANY_PAYROLL_RATES_HREF)

    await act(async () => router.push(companyPayrollWorkerHref(workerId, locked)))
    expect(await screen.findByRole('header', { name: 'Phiếu lương kho' })).toBeOnTheScreen()
    expect(app.pathname()).toBe(`/company-payroll-worker/${workerId}`)
    expect((await screen.findAllByText(new RegExp(label(locked)))).length).toBeGreaterThan(0)
  })

  test('kỳ trên liên kết hỏng thì mở phiếu của tháng này', async () => {
    const workerId = await firstWorkerId()
    await signInAs(MANAGER_EMAIL)
    await openApp(`/company-payroll-worker/${workerId}?period=2026-99`)
    expect(await screen.findByRole('header', { name: 'Phiếu lương kho' })).toBeOnTheScreen()
    expect((await screen.findAllByText(new RegExp(label(currentPayrollPeriod())))).length).toBeGreaterThan(0)
  })

  test('nhân viên kho không mở được màn nào của quản lý', async () => {
    await signInAs(WAREHOUSE_EMAIL)
    for (const url of [COMPANY_PAYROLL_HREF, COMPANY_PAYROLL_RATES_HREF, '/company-payroll-worker/US-0004']) {
      const app = await openApp(url)
      await screen.findAllByRole('header')
      expect(app.pathname()).not.toBe(url)
      await cleanup()
    }
  })
})
