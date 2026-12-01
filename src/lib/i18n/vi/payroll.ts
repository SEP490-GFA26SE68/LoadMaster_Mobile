import { payrollCompany } from './payrollCompany'

/** Màn Phiếu lương của tài xế (và sẵn sàng mở rộng cho các vai trò khác ở Feat 4). */
export const payroll = {
  title: 'Phiếu lương',
  subtitle: 'Thu nhập tháng của bạn',
  loading: 'Đang tải phiếu lương…',
  period: {
    label: 'Tháng {month}/{year}',
    previous: 'Tháng trước',
    next: 'Tháng sau',
    currentButton: 'Tháng này',
  },
  status: {
    DRAFT: 'Bản nháp',
    LOCKED: 'Đã chốt',
    UNCALCULATED: 'Chưa tính',
  },
  summary: {
    totalLabel: 'Tổng thu nhập {period}',
    trips: 'Số chuyến',
    totalKg: 'Khối lượng',
    draftNotice: 'Kỳ lương đang ở trạng thái bản nháp, số liệu có thể thay đổi trước khi quản lý chốt kỳ.',
  },
  breakdown: {
    title: 'Chi tiết thu nhập',
    baseSalary: 'Lương cứng tháng',
    baseSalaryInactiveHint: 'Không áp dụng lương cứng trong kỳ này',
    kgAmount: 'Tiền theo khối lượng',
    kgFormula: '{kg} × {rate}/kg',
    commissionFormula: '{kg} × {rate}/kg × {percent}%',
    kpiMonth: 'KPI tháng',
    kpiProgress: 'Đã chở {totalKg} trên chỉ tiêu {targetKg}',
    kpiAchieved: 'Đạt chỉ tiêu',
    kpiNotAchieved: 'Chưa đạt chỉ tiêu',
    kpiBonus: 'Thưởng KPI',
    penalty: 'Tiền phạt',
    penaltyAmount: '−{amount}',
    handlingAmount: 'Phụ cấp tự bốc xếp',
    handlingFormula: 'Phí bốc dỡ {fee}/kg, tài xế hưởng {percent}',
    commissionAmount: 'Hoa hồng doanh thu',
    total: 'Tổng thực nhận',
  },
  trips: {
    title: 'Chi tiết theo chuyến ({count})',
    empty: 'Không có chuyến hàng hoàn tất trong kỳ này.',
    allocatedKg: 'Khối lượng',
    kgUnit: '{value} kg',
    handlingLabel: 'Phụ cấp bốc xếp',
    commissionLabel: 'Hoa hồng',
    openDetailHint: 'Xem chi tiết chuyến {code}',
    showMore: {
      one: 'Xem thêm {count} chuyến',
      other: 'Xem thêm {count} chuyến',
    },
    showLess: 'Thu gọn',
  },
  uncalculated: {
    title: 'Chưa có phiếu lương {period}',
    description: 'Quản lý chưa tính lương cho kỳ này hoặc bạn chưa có bản ghi lương trong tháng.',
    viewPrevious: 'Xem tháng trước',
  },
  /** Phiếu lương của nhân viên kho (`/api/warehouse/payroll`): máy chủ chỉ cho xem đủ phiếu khi kỳ đã chốt. */
  warehouse: {
    summary: {
      trips: 'Số chuyến',
      packages: 'Số kiện',
      loadedKg: 'Khối lượng',
    },
    breakdown: {
      loadedAmount: 'Tiền theo khối lượng xếp',
      kpiProgress: 'Đã xếp {totalKg} trên chỉ tiêu {targetKg}',
    },
    trips: {
      empty: 'Không có chuyến nào bạn xếp trong kỳ này.',
      loadedOn: 'Xếp ngày {date}',
      packages: '{count} kiện',
    },
    uncalculated: {
      DRAFT: 'Kỳ lương đang được tính. Khối lượng đã xếp, tiền theo khối lượng và KPI hiện khi quản lý chốt kỳ.',
      LOCKED: 'Kỳ lương đã chốt nhưng bạn không có bản ghi lương trong tháng này.',
      none: 'Quản lý chưa tính lương kho cho kỳ này.',
      baseSalary: 'Lương cứng tháng: {amount}',
    },
  },
  /** Phiếu lương của điều phối viên (`/api/dispatcher/payroll`): máy chủ cho xem cả bản nháp. */
  dispatcher: {
    uncalculated: {
      DRAFT: 'Kỳ lương đang được tính nhưng chưa có bản ghi lương của bạn.',
      LOCKED: 'Kỳ lương đã chốt nhưng bạn không có bản ghi lương trong tháng này.',
      none: 'Quản lý chưa tính lương điều phối cho kỳ này.',
    },
  },
  company: payrollCompany,
} as const
