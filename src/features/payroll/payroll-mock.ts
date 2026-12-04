import { getMockDb } from '@/data/mock-db'
import { isVisibleTo } from '@/features/driver/my-trips'

import { dispatcherPayrollSession } from './company/dispatcher-payroll-state'
import { driverPayrollSession } from './company/driver-payroll-state'
import type { PayrollApi } from './payroll-api'
import type { PayrollPeriodKey } from './payroll-period'
import { mockWarehousePayroll } from './warehouse-payroll-mock'

/**
 * Kho mẫu của màn Phiếu lương, đọc cùng bảng lương mà quản lý công ty tính và chốt (`company/driver-payroll-state.ts`): tháng này là bản
 * nháp, hai tháng trước đã chốt (tháng xa hơn không có chuyến), tháng khác chưa tính.
 */
export function mockPayrollApi(): PayrollApi {
  return {
    fetchMyWarehousePayroll: mockWarehousePayroll,
    async fetchMyDispatcherPayroll(period: PayrollPeriodKey) {
      const { viewer, state } = await dispatcherPayrollSession()
      const record = state.periods.get(period)
      const statement = record?.statements.find((item) => item.dispatcherId === viewer.id)
      if (record !== undefined && statement !== undefined) return { ...statement, status: record.status }
      return { calculated: false, period, status: record?.status ?? null, dispatcherId: viewer.id, dispatcherName: viewer.fullName }
    },
    async fetchMyPayroll(period: PayrollPeriodKey) {
      const { viewer, state } = await driverPayrollSession()
      const record = state.periods.get(period)
      const statement = record?.statements.find((item) => item.driverId === viewer.id)
      if (record === undefined || statement === undefined) {
        return { calculated: false, period, status: record?.status ?? null, driverId: viewer.id, driverName: viewer.fullName }
      }
      // Chuyến của phiếu mở được Chi tiết chuyến khi tài xế đang thấy chuyến nào đó của kho mẫu.
      const known = (await getMockDb().listTrips()).filter((trip) => isVisibleTo(trip, viewer)).map((trip) => trip.id)
      const trips = statement.trips.map((trip, index) => ({ ...trip, tripId: known[index] ?? trip.tripId }))
      return { ...statement, status: record.status, trips }
    },
  }
}
