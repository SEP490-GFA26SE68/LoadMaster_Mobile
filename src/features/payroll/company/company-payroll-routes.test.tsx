import { act, cleanup, screen } from '@testing-library/react-native'
import { router } from 'expo-router'
import { renderRouter } from 'expo-router/testing-library'

import { resetMockDb } from '@/data/mock-db'
import { clearStored, signInAs } from '@/test/render'
import { WAREHOUSE_EMAIL } from '@/test/warehouse-flow'

import { currentPayrollPeriod, payrollPeriodParts, shiftPayrollPeriod } from '../payroll-period'
import { COMPANY_PAYROLL_HREF, companyPayrollPersonHref, companyPayrollRatesHref } from './company-payroll-routes'
import { PAYROLL_GROUPS } from './payroll-groups'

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

const RATES_TITLES = { driver: 'Mức lương tài xế', dispatcher: 'Mức lương điều phối', warehouse: 'Mức lương nhân viên kho' }
const STATEMENT_TITLES = { driver: 'Phiếu lương tài xế', dispatcher: 'Phiếu lương điều phối', warehouse: 'Phiếu lương kho' }
const PEOPLE = { driver: 'US-0004', dispatcher: 'US-0001', warehouse: 'US-0003' }

describe('route bảng lương của quản lý công ty', () => {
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

  test.each(PAYROLL_GROUPS)('quản lý công ty mở được bảng lương, mức lương và phiếu của một người đúng kỳ: %s', async (group) => {
    await signInAs(MANAGER_EMAIL)
    const app = await openApp(COMPANY_PAYROLL_HREF)
    expect(await screen.findByRole('header', { name: 'Bảng lương' })).toBeOnTheScreen()

    await act(async () => router.push(companyPayrollRatesHref(group)))
    expect(await screen.findByRole('header', { name: RATES_TITLES[group] })).toBeOnTheScreen()
    expect(app.pathname()).toBe('/company-payroll-rates')

    await act(async () => router.push(companyPayrollPersonHref(group, PEOPLE[group], locked)))
    expect(await screen.findByRole('header', { name: STATEMENT_TITLES[group] })).toBeOnTheScreen()
    expect((await screen.findAllByText(new RegExp(label(locked)))).length).toBeGreaterThan(0)
  })

  test('nhóm lạ trên liên kết mở mức lương tài xế', async () => {
    await signInAs(MANAGER_EMAIL)
    await openApp('/company-payroll-rates?group=khac')
    expect(await screen.findByRole('header', { name: RATES_TITLES.driver })).toBeOnTheScreen()
  })

  test('kỳ trên liên kết hỏng thì mở phiếu của tháng này', async () => {
    await signInAs(MANAGER_EMAIL)
    await openApp(`/company-payroll-worker/${PEOPLE.warehouse}?period=2026-99`)
    expect(await screen.findByRole('header', { name: 'Phiếu lương kho' })).toBeOnTheScreen()
    expect((await screen.findAllByText(new RegExp(label(currentPayrollPeriod())))).length).toBeGreaterThan(0)
  })

  test('nhân viên kho không mở được màn nào của quản lý', async () => {
    await signInAs(WAREHOUSE_EMAIL)
    for (const url of [
      COMPANY_PAYROLL_HREF,
      '/company-payroll-rates',
      '/company-payroll-driver/US-0004',
      '/company-payroll-dispatcher/US-0001',
      '/company-payroll-worker/US-0003',
    ]) {
      const app = await openApp(url)
      await screen.findAllByRole('header')
      expect(app.pathname()).not.toBe(url)
      await cleanup()
    }
  })
})
