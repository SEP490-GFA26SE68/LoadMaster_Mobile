import { createFormatter } from '@/lib/format'
import { createTranslator } from '@/lib/i18n'

import type { DashboardSummary } from '../dashboard-summary'
import { reportFileName, reportHtml } from './report-html'

const SUMMARY: DashboardSummary = {
  period: { from: '2026-09-01', to: '2026-09-14' },
  tripCount: 4,
  completedCount: 3,
  fill: { averagePercent: 78.44, planCount: 2, isMockResult: true },
  deliveredWeightKg: 12345.5,
  delivery: { cleanPercent: 99.2, cleanItems: 248, finishedItems: 250 },
  vehicles: { inUse: 3, total: 8, byStatus: { available: 4, in_use: 3, maintenance: 1, retired: 0 } },
  fillByDay: [],
  tripsByStatus: [
    { status: 'IN_TRANSIT', count: 1 },
    { status: 'DELIVERED', count: 3 },
  ],
  byVehicle: [
    { vehicleId: 'VEHICLE-001', vehicleName: 'Hino 8T · 51C-123.45', tripCount: 3, deliveredWeightKg: 12345.5, averageFillPercent: 78.44 },
    { vehicleId: 'VEHICLE-002', vehicleName: 'Isuzu 3,5T', tripCount: 1, deliveredWeightKg: 0, averageFillPercent: null },
  ],
  trips: [
    {
      id: 'TRIP-001',
      name: 'Biên Hoà <Long An> & "Tân An"',
      scheduledDate: '2026-09-14',
      vehicleName: 'Hino 8T · 51C-123.45',
      driverName: 'Trần Văn Bình',
      status: 'IN_TRANSIT',
      volumePercent: 78.44,
      sub: null,
      packageCount: 132,
      cargoWeightKg: 5400,
      deliveredWeightKg: 0,
      issueCount: 1,
    },
    {
      id: 'TRIP-002',
      name: 'Tuyến Thủ Đức',
      scheduledDate: '2026-09-12',
      vehicleName: 'Isuzu 3,5T',
      driverName: null,
      status: 'PLANNED',
      volumePercent: null,
      sub: { kind: 'awaitingApproval' },
      packageCount: 20,
      cargoWeightKg: 640.5,
      deliveredWeightKg: 0,
      issueCount: 0,
    },
  ],
}

const VI = {
  locale: 'vi' as const,
  t: createTranslator('vi'),
  format: createFormatter('vi-VN'),
  exportedAt: new Date('2026-09-14T03:05:00Z'),
  tripDetails: true,
  allTrips: true,
}

const decode = (text: string) =>
  text.replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&quot;', '"').replaceAll('&#39;', "'").replaceAll('&amp;', '&')

/** Chữ của từng ô, theo bảng rồi theo hàng. */
function tables(html: string): string[][][] {
  return [...html.matchAll(/<table[^>]*>([\s\S]*?)<\/table>/g)].map(([, table = '']) =>
    [...table.matchAll(/<tr>([\s\S]*?)<\/tr>/g)].map(([, row = '']) =>
      [...row.matchAll(/<t[hd][^>]*>([\s\S]*?)<\/t[hd]>/g)].map(([, cell = '']) => decode(cell.replaceAll(/<[^>]+>/g, ''))),
    ),
  )
}

test('đầu báo cáo: tên, kỳ và giờ xuất', () => {
  const html = reportHtml(SUMMARY, VI)
  expect(html).toContain('<h1>Báo cáo vận hành</h1>')
  expect(html).toContain('Kỳ: 01/09/2026 – 14/09/2026')
  expect(html).toContain('Xuất lúc: 10:05 14/09/2026')
})

test('bảng số của kỳ: mỗi số kèm nguồn, tỷ lệ của mock mang MOCK RESULT', () => {
  const html = reportHtml(SUMMARY, VI)
  expect(tables(html)[0]).toEqual([
    ['Chỉ số', 'Giá trị', 'Nguồn'],
    ['Chuyến trong kỳ', '4 chuyến', VI.t('manager.kpi.tripsNote')],
    ['Chuyến hoàn thành', '3 chuyến', ''],
    ['Lấp đầy thể tích trung bình', '78,4%', VI.t('manager.kpi.fillNote', { count: 2 })],
    ['Khối lượng đã giao', '12.345,5 kg', VI.t('manager.kpi.deliveredNote')],
    ['Kiện giao không sự cố', '99,2%', VI.t('manager.kpi.cleanNote', { clean: '248', total: '250' })],
    ['Xe đang phục vụ chuyến', '3 xe', VI.t('manager.kpi.vehiclesNote')],
  ])
  expect(html).toContain('MOCK RESULT')
  expect(html).toContain(VI.t('manager.export.overview.mockNote'))
})

test('số của máy chủ không mang MOCK RESULT; tỷ lệ chưa tính được là "—" kèm lý do', () => {
  const html = reportHtml(
    { ...SUMMARY, fill: { averagePercent: null, planCount: 0, isMockResult: false }, delivery: { cleanPercent: null, cleanItems: 0, finishedItems: 0 } },
    VI,
  )
  expect(html).not.toContain('MOCK RESULT')
  expect(tables(html)[0]).toContainEqual(['Lấp đầy thể tích trung bình', '—', VI.t('manager.kpi.fillEmpty')])
  expect(tables(html)[0]).toContainEqual(['Kiện giao không sự cố', '—', VI.t('manager.kpi.cleanEmpty')])
})

test('chuyến theo trạng thái và theo xe', () => {
  const [, status, vehicles] = tables(reportHtml(SUMMARY, VI))
  expect(status).toEqual([
    ['Trạng thái', 'Số chuyến', 'Tỷ lệ'],
    ['Đang vận chuyển', '1', '25,0%'],
    ['Đã giao', '3', '75,0%'],
  ])
  expect(vehicles?.slice(1)).toEqual([
    ['VEHICLE-001', 'Hino 8T · 51C-123.45', '3', '12.345,5', '78,4%'],
    ['VEHICLE-002', 'Isuzu 3,5T', '1', '0', '—'],
  ])
})

test('bảng chuyến: dòng phụ cạnh trạng thái, chữ người dùng nhập không thành HTML', () => {
  const html = reportHtml(SUMMARY, VI)
  const trips = tables(html)[3]
  expect(trips?.[0]).toHaveLength(12)
  expect(trips?.[1]).toEqual([
    'TRIP-001',
    'Biên Hoà <Long An> & "Tân An"',
    '14/09/2026',
    'Hino 8T · 51C-123.45',
    'Trần Văn Bình',
    'Đang vận chuyển',
    '—',
    '132',
    '5.400',
    '78,4%',
    '0',
    '1',
  ])
  expect(trips?.[2]).toEqual(['TRIP-002', 'Tuyến Thủ Đức', '12/09/2026', 'Isuzu 3,5T', '—', 'Đã lập kế hoạch', 'Chờ duyệt', '20', '640,5', '—', '0', '0'])
  expect(html).toContain('Biên Hoà &lt;Long An&gt; &amp; &quot;Tân An&quot;')
})

test('máy chủ chỉ trả các chuyến gần nhất và không có cột chi tiết: bảng mang tên đó, bỏ hẳn cột', () => {
  const html = reportHtml(SUMMARY, { ...VI, tripDetails: false, allTrips: false })
  expect(html).toContain(`<h2>${VI.t('manager.export.sheets.recentTrips')}</h2>`)
  expect(tables(html)[3]?.[0]).toHaveLength(7)
  expect(tables(html)[3]?.[2]).toEqual(['TRIP-002', 'Tuyến Thủ Đức', '12/09/2026', 'Isuzu 3,5T', '—', 'Đã lập kế hoạch', '—'])
})

test('kỳ không có chuyến gắn xe thì không có bảng xe', () => {
  const html = reportHtml({ ...SUMMARY, byVehicle: [] }, VI)
  expect(html).not.toContain(`<h2>${VI.t('manager.export.sheets.vehicles')}</h2>`)
  expect(tables(html)).toHaveLength(3)
})

test('bản tiếng Anh', () => {
  const html = reportHtml(SUMMARY, { ...VI, locale: 'en', t: createTranslator('en'), format: createFormatter('en-US') })
  expect(html).toContain('<html lang="en">')
  expect(html).toContain('12,345.5 kg')
  expect(html).not.toMatch(/Chuyến|Trạng thái|Nguồn/)
})

test('tên tệp có kỳ', () => {
  expect(reportFileName(SUMMARY.period)).toBe('bao-cao-van-hanh_2026-09-01_2026-09-14.pdf')
})
