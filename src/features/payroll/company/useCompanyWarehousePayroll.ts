import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import type { PayrollPeriodKey } from '../payroll-period'
import { payrollKeys } from '../usePayrollQueries'
import {
  calculateWarehousePayroll,
  deleteWarehousePayrollDraft,
  fetchWarehousePayrollPeriod,
  fetchWarehousePayrollWorker,
  listWarehousePayrollRates,
  lockWarehousePayroll,
  saveWarehousePayrollRate,
  setWarehouseBaseSalary,
  unlockWarehousePayroll,
} from './company-warehouse-payroll-api'

/** Khoá của bảng lương kho công ty, nằm dưới `['payroll']` nên mọi lần ghi làm mới cả phiếu lương. */
const companyKeys = {
  rates: ['payroll', 'company-warehouse', 'rates'] as const,
  period: (period: PayrollPeriodKey) => ['payroll', 'company-warehouse', 'period', period] as const,
  worker: (period: PayrollPeriodKey, workerId: string) => ['payroll', 'company-warehouse', 'worker', period, workerId] as const,
}

const STALE_MS = 60_000

export function useWarehousePayrollRates() {
  return useQuery({ queryKey: companyKeys.rates, queryFn: listWarehousePayrollRates, staleTime: STALE_MS })
}

export function useWarehousePayrollPeriod(period: PayrollPeriodKey) {
  return useQuery({ queryKey: companyKeys.period(period), queryFn: () => fetchWarehousePayrollPeriod(period), staleTime: STALE_MS })
}

export function useWarehousePayrollWorker(period: PayrollPeriodKey, workerId: string) {
  return useQuery({
    queryKey: companyKeys.worker(period, workerId),
    queryFn: () => fetchWarehousePayrollWorker(period, workerId),
    staleTime: STALE_MS,
  })
}

function usePayrollMutation<TInput>(mutationFn: (input: TInput) => Promise<unknown>) {
  const client = useQueryClient()
  return useMutation({ mutationFn, onSettled: () => client.invalidateQueries({ queryKey: payrollKeys.all }) })
}

export type PeriodAction = 'calculate' | 'lock' | 'unlock' | 'deleteDraft'

const PERIOD_ACTIONS: Record<PeriodAction, (period: PayrollPeriodKey) => Promise<unknown>> = {
  calculate: calculateWarehousePayroll,
  lock: lockWarehousePayroll,
  unlock: unlockWarehousePayroll,
  deleteDraft: deleteWarehousePayrollDraft,
}

/** Một mutation cho cả bốn việc của kỳ lương: lúc một việc đang chạy thì các nút khác khoá theo. */
export function usePeriodAction() {
  return usePayrollMutation(({ action, period }: { readonly action: PeriodAction; readonly period: PayrollPeriodKey }) => PERIOD_ACTIONS[action](period))
}

export function useSaveWarehousePayrollRate() {
  return usePayrollMutation(saveWarehousePayrollRate)
}

export function useSetWarehouseBaseSalary() {
  return usePayrollMutation(setWarehouseBaseSalary)
}
