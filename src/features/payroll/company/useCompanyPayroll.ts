import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import type { PayrollPeriodKey } from '../payroll-period'
import { payrollKeys } from '../usePayrollQueries'
import { fetchDispatcherPayrollStatement, updateDispatcherLine } from './company-dispatcher-payroll-api'
import { fetchDriverPayrollStatement, setDriverPenalty } from './company-driver-payroll-api'
import { PAYROLL_SOURCES, saveCompanyRate, type RateValues } from './company-payroll-sources'
import { fetchWarehousePayrollWorker } from './company-warehouse-payroll-api'
import type { PayrollGroup, PersonBaseSalaryInput } from './payroll-groups'

/** Khoá của bảng lương công ty, nằm dưới `['payroll']` nên mọi lần ghi làm mới cả phiếu lương. */
const companyKeys = {
  rates: (group: PayrollGroup) => ['payroll', 'company', group, 'rates'] as const,
  period: (group: PayrollGroup, period: PayrollPeriodKey) => ['payroll', 'company', group, 'period', period] as const,
  person: (group: PayrollGroup, period: PayrollPeriodKey, personId: string) => ['payroll', 'company', group, 'person', period, personId] as const,
}

const STALE_MS = 60_000

export function useCompanyPayrollRates(group: PayrollGroup) {
  return useQuery({ queryKey: companyKeys.rates(group), queryFn: () => PAYROLL_SOURCES[group].listRates(), staleTime: STALE_MS })
}

export function useCompanyPayrollPeriod(group: PayrollGroup, period: PayrollPeriodKey) {
  return useQuery({ queryKey: companyKeys.period(group, period), queryFn: () => PAYROLL_SOURCES[group].fetchPeriod(period), staleTime: STALE_MS })
}

export function useDriverStatement(period: PayrollPeriodKey, driverId: string) {
  return useQuery({
    queryKey: companyKeys.person('driver', period, driverId),
    queryFn: () => fetchDriverPayrollStatement(period, driverId),
    staleTime: STALE_MS,
  })
}

export function useDispatcherStatement(period: PayrollPeriodKey, dispatcherId: string) {
  return useQuery({
    queryKey: companyKeys.person('dispatcher', period, dispatcherId),
    queryFn: () => fetchDispatcherPayrollStatement(period, dispatcherId),
    staleTime: STALE_MS,
  })
}

export function useWarehouseStatement(period: PayrollPeriodKey, workerId: string) {
  return useQuery({
    queryKey: companyKeys.person('warehouse', period, workerId),
    queryFn: () => fetchWarehousePayrollWorker(period, workerId),
    staleTime: STALE_MS,
  })
}

function usePayrollMutation<TInput>(mutationFn: (input: TInput) => Promise<unknown>) {
  const client = useQueryClient()
  return useMutation({ mutationFn, onSettled: () => client.invalidateQueries({ queryKey: payrollKeys.all }) })
}

export type PeriodAction = 'calculate' | 'lock' | 'unlock' | 'deleteDraft'

type PeriodActionInput = { readonly group: PayrollGroup; readonly action: PeriodAction; readonly period: PayrollPeriodKey }

/** Một mutation cho cả bốn việc của kỳ lương: lúc một việc đang chạy thì các nút khác khoá theo. */
export function usePeriodAction() {
  return usePayrollMutation(({ group, action, period }: PeriodActionInput) => PAYROLL_SOURCES[group][action](period))
}

export function useSaveCompanyRate() {
  return usePayrollMutation(({ period, values }: { readonly period: PayrollPeriodKey; readonly values: RateValues }) => saveCompanyRate(period, values))
}

export function useSetBaseSalary(group: PayrollGroup) {
  return usePayrollMutation((input: PersonBaseSalaryInput) => PAYROLL_SOURCES[group].setBaseSalary(input))
}

export function useSetDriverPenalty() {
  return usePayrollMutation(setDriverPenalty)
}

export function useUpdateDispatcherLine() {
  return usePayrollMutation(updateDispatcherLine)
}
