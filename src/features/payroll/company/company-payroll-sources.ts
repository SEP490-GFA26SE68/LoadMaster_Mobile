import type { PayrollPeriodKey } from '../payroll-period'
import * as dispatcherApi from './company-dispatcher-payroll-api'
import type { DispatcherPayrollPeriod, DispatcherPayrollRate, DispatcherPayrollRateInput } from './company-dispatcher-payroll-model'
import * as driverApi from './company-driver-payroll-api'
import type { DriverPayrollPeriod, DriverPayrollRate, DriverPayrollRateInput } from './company-driver-payroll-model'
import * as warehouseApi from './company-warehouse-payroll-api'
import type { WarehousePayrollPeriod, WarehousePayrollRate, WarehousePayrollRateInput } from './company-warehouse-payroll-model'
import type { PayrollGroup, PersonBaseSalaryInput } from './payroll-groups'

type Grouped<Driver, Dispatcher, Warehouse> =
  | ({ readonly group: 'driver' } & Driver)
  | ({ readonly group: 'dispatcher' } & Dispatcher)
  | ({ readonly group: 'warehouse' } & Warehouse)

/** Phiên bản mức lương của một nhóm, kèm tên nhóm để màn chọn cách vẽ. */
export type CompanyPayrollRate = Grouped<DriverPayrollRate, DispatcherPayrollRate, WarehousePayrollRate>

/** Bảng lương một kỳ của một nhóm. */
export type CompanyPayrollBoard = Grouped<DriverPayrollPeriod, DispatcherPayrollPeriod, WarehousePayrollPeriod>

/** Số của form mức lương, chưa có tháng áp dụng. `rate` tách khỏi `group` vì máy chủ nhận nguyên `rate` làm thân yêu cầu. */
export type RateValues = Grouped<
  { readonly rate: Omit<DriverPayrollRateInput, 'period'> },
  { readonly rate: Omit<DispatcherPayrollRateInput, 'period'> },
  { readonly rate: Omit<WarehousePayrollRateInput, 'period'> }
>

/** Việc giống nhau của ba nhóm lương; mỗi nhóm gọi đúng endpoint của mình. */
type PayrollSource = {
  readonly listRates: () => Promise<readonly CompanyPayrollRate[]>
  /** `null`: kỳ chưa tính. */
  readonly fetchPeriod: (period: PayrollPeriodKey) => Promise<CompanyPayrollBoard | null>
  readonly calculate: (period: PayrollPeriodKey) => Promise<unknown>
  readonly lock: (period: PayrollPeriodKey) => Promise<unknown>
  readonly unlock: (period: PayrollPeriodKey) => Promise<unknown>
  readonly deleteDraft: (period: PayrollPeriodKey) => Promise<unknown>
  readonly setBaseSalary: (input: PersonBaseSalaryInput) => Promise<unknown>
}

export const PAYROLL_SOURCES: Readonly<Record<PayrollGroup, PayrollSource>> = {
  driver: {
    listRates: async () => (await driverApi.listDriverPayrollRates()).map((rate) => ({ group: 'driver', ...rate })),
    fetchPeriod: async (period) => {
      const board = await driverApi.fetchDriverPayrollPeriod(period)
      return board === null ? null : { group: 'driver', ...board }
    },
    calculate: driverApi.calculateDriverPayroll,
    lock: driverApi.lockDriverPayroll,
    unlock: driverApi.unlockDriverPayroll,
    deleteDraft: driverApi.deleteDriverPayrollDraft,
    setBaseSalary: driverApi.setDriverBaseSalary,
  },
  dispatcher: {
    listRates: async () => (await dispatcherApi.listDispatcherPayrollRates()).map((rate) => ({ group: 'dispatcher', ...rate })),
    fetchPeriod: async (period) => {
      const board = await dispatcherApi.fetchDispatcherPayrollPeriod(period)
      return board === null ? null : { group: 'dispatcher', ...board }
    },
    calculate: dispatcherApi.calculateDispatcherPayroll,
    lock: dispatcherApi.lockDispatcherPayroll,
    unlock: dispatcherApi.unlockDispatcherPayroll,
    deleteDraft: dispatcherApi.deleteDispatcherPayrollDraft,
    setBaseSalary: dispatcherApi.setDispatcherBaseSalary,
  },
  warehouse: {
    listRates: async () => (await warehouseApi.listWarehousePayrollRates()).map((rate) => ({ group: 'warehouse', ...rate })),
    fetchPeriod: async (period) => {
      const board = await warehouseApi.fetchWarehousePayrollPeriod(period)
      return board === null ? null : { group: 'warehouse', ...board }
    },
    calculate: warehouseApi.calculateWarehousePayroll,
    lock: warehouseApi.lockWarehousePayroll,
    unlock: warehouseApi.unlockWarehousePayroll,
    deleteDraft: warehouseApi.deleteWarehousePayrollDraft,
    setBaseSalary: warehouseApi.setWarehouseBaseSalary,
  },
}

export function saveCompanyRate(period: PayrollPeriodKey, values: RateValues): Promise<unknown> {
  switch (values.group) {
    case 'driver':
      return driverApi.saveDriverPayrollRate({ period, ...values.rate })
    case 'dispatcher':
      return dispatcherApi.saveDispatcherPayrollRate({ period, ...values.rate })
    case 'warehouse':
      return warehouseApi.saveWarehousePayrollRate({ period, ...values.rate })
  }
}
