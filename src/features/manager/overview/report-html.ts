import { calendarDate } from '@/lib/calendar-date'
import type { Formatter } from '@/lib/format'
import type { Locale, TFunction } from '@/lib/i18n'
import { colors } from '@/theme/tokens'

import type { DateRange } from '../dashboard-period'
import type { DashboardSummary, DashboardTripView } from '../dashboard-summary'
import { subLabel } from './sub-label'

type ReportOptions = {
  locale: Locale
  t: TFunction
  format: Formatter
  exportedAt: Date
  /** Nguồn có dòng phụ, số kiện, khối lượng và sự cố của từng chuyến. */
  tripDetails: boolean
  /** Nguồn trả mọi chuyến của kỳ, không chỉ các chuyến gần nhất. */
  allTrips: boolean
}

type Column = { label: string; numeric?: boolean }

/** Tên tệp có kỳ, ngày dạng `YYYY-MM-DD` để sắp đúng thứ tự trong thư mục; như báo cáo .xlsx của web. */
export function reportFileName({ from, to }: DateRange): string {
  return `bao-cao-van-hanh_${from}_${to}.pdf`
}

/**
 * Báo cáo vận hành của kỳ thành trang HTML để máy dựng PDF — cùng nội dung với báo cáo .xlsx của web: số của kỳ kèm nguồn, chuyến theo
 * trạng thái, theo xe, từng chuyến. Cột nguồn không có thì bỏ hẳn; giá trị chưa tính được là "—". Mọi chữ qua `escapeHtml`.
 */
export function reportHtml(summary: DashboardSummary, options: ReportOptions): string {
  const { locale, t, format, exportedAt, allTrips } = options
  const day = (value: string) => format.date(calendarDate(value))
  const line = (label: string, value: string) => `<p>${escapeHtml(`${label}: ${value}`)}</p>`
  const period = t('manager.period.range', { from: day(summary.period.from), to: day(summary.period.to) })
  const exported = t('manager.dateTime', { time: format.time(exportedAt), date: format.date(exportedAt) })
  return [
    `<!doctype html><html lang="${locale}"><head><meta charset="utf-8"><title>${escapeHtml(reportFileName(summary.period))}</title><style>${STYLE}</style></head><body>`,
    `<h1>${escapeHtml(t('manager.export.overview.title'))}</h1>`,
    line(t('manager.export.overview.period'), period),
    line(t('manager.export.overview.exportedAt'), exported),
    overviewTable(summary, options),
    summary.fill.isMockResult ? `<p><strong>MOCK RESULT</strong> · ${escapeHtml(t('manager.export.overview.mockNote'))}</p>` : '',
    section(t('manager.charts.status.title'), statusTable(summary, options)),
    summary.byVehicle.length === 0 ? '' : section(t('manager.export.sheets.vehicles'), vehicleTable(summary, options)),
    section(t(`manager.export.sheets.${allTrips ? 'trips' : 'recentTrips'}`), tripTable(summary.trips, options)),
    '</body></html>',
  ].join('')
}

function overviewTable(summary: DashboardSummary, { t, format }: ReportOptions): string {
  const { fill, delivery, vehicles } = summary
  const trips = (count: number) => t('manager.charts.status.total', { count })
  const percent = (value: number | null) => (value === null ? t('manager.noValue') : format.percent(value))
  const clean = { clean: format.integer(delivery.cleanItems), total: format.integer(delivery.finishedItems) }
  return table(
    [
      { label: t('manager.export.overview.metric') },
      { label: t('manager.export.overview.value'), numeric: true },
      { label: t('manager.export.overview.source') },
    ],
    [
      [t('manager.export.overview.tripCount'), trips(summary.tripCount), t('manager.kpi.tripsNote')],
      [t('manager.kpi.trips'), trips(summary.completedCount), ''],
      [
        t('manager.kpi.fill'),
        percent(fill.averagePercent),
        fill.averagePercent === null ? t('manager.kpi.fillEmpty') : t('manager.kpi.fillNote', { count: fill.planCount }),
      ],
      [t('manager.kpi.delivered'), format.weight(summary.deliveredWeightKg), t('manager.kpi.deliveredNote')],
      [t('manager.kpi.clean'), percent(delivery.cleanPercent), delivery.cleanPercent === null ? t('manager.kpi.cleanEmpty') : t('manager.kpi.cleanNote', clean)],
      [t('manager.kpi.vehicles'), `${format.integer(vehicles.inUse)} ${t('manager.export.units.vehicles')}`, t('manager.kpi.vehiclesNote')],
    ],
  )
}

function statusTable({ tripsByStatus, tripCount }: DashboardSummary, { t, format }: ReportOptions): string {
  return table(
    [
      { label: t('manager.charts.status.status') },
      { label: t('manager.charts.status.count'), numeric: true },
      { label: t('manager.charts.status.share'), numeric: true },
    ],
    tripsByStatus
      .filter(({ count }) => count > 0)
      .map(({ status, count }) => [t(`status.${status}`), format.integer(count), format.percent((count / tripCount) * 100)]),
  )
}

function vehicleTable({ byVehicle }: DashboardSummary, { t, format }: ReportOptions): string {
  return table(
    [
      { label: t('manager.export.vehicles.id') },
      { label: t('manager.export.vehicles.name') },
      { label: t('manager.export.vehicles.trips'), numeric: true },
      { label: t('manager.export.vehicles.delivered'), numeric: true },
      { label: t('manager.export.vehicles.fill'), numeric: true },
    ],
    byVehicle.map(({ vehicleId, vehicleName, tripCount, deliveredWeightKg, averageFillPercent }) => [
      vehicleId,
      vehicleName,
      format.integer(tripCount),
      format.lengthValue(deliveredWeightKg),
      averageFillPercent === null ? t('manager.noValue') : format.percent(averageFillPercent),
    ]),
  )
}

function tripTable(trips: readonly DashboardTripView[], { t, format, tripDetails }: ReportOptions): string {
  const none = t('manager.noValue')
  const number = (value: number | undefined) => (value === undefined ? none : format.lengthValue(value))
  const columns: (Column & { detail?: boolean; cell: (trip: DashboardTripView) => string })[] = [
    { label: t('manager.export.trips.id'), cell: (trip) => trip.id },
    { label: t('manager.export.trips.name'), cell: (trip) => trip.name },
    { label: t('manager.export.trips.date'), cell: (trip) => format.date(calendarDate(trip.scheduledDate)) },
    { label: t('manager.export.trips.vehicle'), cell: (trip) => trip.vehicleName || none },
    { label: t('manager.export.trips.driver'), cell: (trip) => trip.driverName ?? none },
    { label: t('manager.export.trips.status'), cell: (trip) => t(`status.${trip.status}`) },
    { label: t('manager.export.trips.statusDetail'), detail: true, cell: ({ sub }) => (sub ? subLabel(sub, t) : none) },
    { label: t('manager.export.trips.packages'), detail: true, numeric: true, cell: (trip) => number(trip.packageCount) },
    { label: t('manager.export.trips.cargoWeight'), detail: true, numeric: true, cell: (trip) => number(trip.cargoWeightKg) },
    { label: t('manager.export.trips.volume'), numeric: true, cell: ({ volumePercent }) => (volumePercent === null ? none : format.percent(volumePercent)) },
    { label: t('manager.export.trips.delivered'), detail: true, numeric: true, cell: (trip) => number(trip.deliveredWeightKg) },
    { label: t('manager.export.trips.issues'), detail: true, numeric: true, cell: (trip) => number(trip.issueCount) },
  ]
  const shown = columns.filter(({ detail }) => tripDetails || !detail)
  return table(
    shown,
    trips.map((trip) => shown.map(({ cell }) => cell(trip))),
  )
}

const section = (title: string, body: string) => `<h2>${escapeHtml(title)}</h2>${body}`

function table(columns: readonly Column[], rows: readonly (readonly string[])[]): string {
  const cell = (tag: 'td' | 'th', value: string, column: Column | undefined) =>
    `<${tag}${column?.numeric ? ' class="number"' : ''}>${escapeHtml(value)}</${tag}>`
  const head = columns.map((column) => cell('th', column.label, column)).join('')
  const body = rows.map((row) => `<tr>${row.map((value, index) => cell('td', value, columns[index])).join('')}</tr>`).join('')
  return `<table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>`
}

/** `&` đứng đầu: thay sau thì thay cả `&` của các mã vừa sinh. */
const ENTITIES = Object.entries({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })

function escapeHtml(text: string): string {
  return ENTITIES.reduce((escaped, [char, entity]) => escaped.replaceAll(char, entity), text)
}

/* Trang in: đầu bảng lặp lại ở mỗi trang, một hàng không bị cắt đôi. */
const STYLE = `
@page { size: A4 landscape; margin: 12mm; }
body { margin: 0; font-family: sans-serif; font-size: 10pt; color: ${colors.text}; }
h1 { margin: 0 0 8pt; font-size: 18pt; }
h2 { margin: 18pt 0 6pt; font-size: 12pt; page-break-after: avoid; }
p { margin: 0 0 4pt; color: ${colors.text2}; }
table { width: 100%; margin-top: 8pt; border-collapse: collapse; }
thead { display: table-header-group; }
tr { page-break-inside: avoid; }
th, td { padding: 4pt 6pt; border-bottom: 0.5pt solid ${colors.border}; text-align: left; vertical-align: top; }
th { font-weight: 600; color: ${colors.text2}; background: ${colors.surface}; }
.number { text-align: right; font-variant-numeric: tabular-nums; }
`
