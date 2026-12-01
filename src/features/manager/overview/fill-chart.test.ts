import { barWidth, columnAt, columnWidth, hasFill, labelStep, lastFilled, MAX_BAR, MIN_COLUMN, nextFilled } from './fill-chart'

const day = (date: string, averagePercent: number | null, planCount = averagePercent === null ? 0 : 1) => ({ date, averagePercent, planCount })
const DAYS = [day('2026-09-10', null), day('2026-09-11', 60), day('2026-09-12', null), day('2026-09-13', 80, 2), day('2026-09-14', null)]

describe('khổ biểu đồ lấp đầy theo ngày', () => {
  test('ít ngày: cột chia đều bề rộng, vạch không rộng quá 24', () => {
    expect(columnWidth(300, 5)).toBe(60)
    expect(barWidth(60)).toBe(MAX_BAR)
  })

  test('nhiều ngày: cột không hẹp hơn mức tối thiểu, vạch chừa 2 px', () => {
    expect(columnWidth(300, 366)).toBe(MIN_COLUMN)
    expect(barWidth(MIN_COLUMN)).toBe(MIN_COLUMN - 2)
  })

  test('chưa đo được bề rộng hay không có ngày nào: vẫn là một số dùng được', () => {
    expect(columnWidth(0, 30)).toBe(MIN_COLUMN)
    expect(columnWidth(300, 0)).toBe(300)
  })

  test('nhãn ngày cách nhau đủ chỗ cho chữ', () => {
    expect(labelStep(60)).toBe(1)
    expect(labelStep(20)).toBe(3)
    expect(labelStep(8)).toBe(6)
  })
})

describe('chọn ngày trên biểu đồ', () => {
  test('có ngày nào có số không', () => {
    expect(hasFill(DAYS)).toBe(true)
    expect(hasFill([day('2026-09-10', null)])).toBe(false)
  })

  test('mở ra ở ngày cuối cùng có số', () => {
    expect(lastFilled(DAYS)).toBe(3)
    expect(lastFilled([day('2026-09-10', null)])).toBeNull()
  })

  test('chạm vào cột có số thì chọn đúng cột đó', () => {
    expect(columnAt(DAYS, 60 * 1 + 5, 60)).toBe(1)
  })

  test('chạm vào ngày trống thì chọn ngày có số gần nhất, bằng nhau lấy ngày sau', () => {
    expect(columnAt(DAYS, 5, 60)).toBe(1)
    expect(columnAt(DAYS, 60 * 4 + 50, 60)).toBe(3)
    expect(columnAt(DAYS, 60 * 2 + 30, 60)).toBe(3)
  })

  test('chạm ngoài biểu đồ vẫn chọn ngày gần mép', () => {
    expect(columnAt(DAYS, -20, 60)).toBe(1)
    expect(columnAt(DAYS, 9999, 60)).toBe(3)
    expect(columnAt([day('2026-09-10', null)], 10, 60)).toBeNull()
  })

  test('ngày trước / ngày sau bỏ qua ngày trống, hết thì không có', () => {
    expect(nextFilled(DAYS, 3, -1)).toBe(1)
    expect(nextFilled(DAYS, 1, 1)).toBe(3)
    expect(nextFilled(DAYS, 1, -1)).toBeNull()
    expect(nextFilled(DAYS, 3, 1)).toBeNull()
  })
})
