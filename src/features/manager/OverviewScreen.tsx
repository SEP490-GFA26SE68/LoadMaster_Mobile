import { useState } from 'react'

import { AppText } from '@/components/AppText'
import { Banner } from '@/components/Banner'
import { FilterChips, type FilterChip } from '@/components/FilterChips'
import { Screen } from '@/components/Screen'
import { EmptyState, ErrorState, LoadingState } from '@/components/StateView'
import { WorkActions } from '@/features/assistant/WorkActions'
import { calendarDate } from '@/lib/calendar-date'
import { dataErrorMessage, useFormat, useT } from '@/lib/i18n'
import { vnDate } from '@/lib/mock-db'
import { useTheme } from '@/theme/theme'

import { DEFAULT_PERIOD, PERIOD_PRESETS, resolvePeriod, type DateRange, type PeriodPreset, type PeriodSelection } from './dashboard-period'
import type { DashboardSummary } from './dashboard-summary'
import { ExportReport } from './overview/ExportReport'
import { FillByDayCard } from './overview/FillByDayCard'
import { FleetCard } from './overview/FleetCard'
import { KpiTiles } from './overview/KpiTiles'
import { PeriodSheet } from './overview/PeriodSheet'
import { RecentTripsCard } from './overview/RecentTripsCard'
import { ShortcutGrid } from './overview/ShortcutGrid'
import { StatusCountsCard } from './overview/StatusCountsCard'
import { WeightByVehicleCard } from './overview/WeightByVehicleCard'
import { SHORTCUTS } from './shortcuts'
import { useDashboard, useDashboardCapabilities, useRefreshDashboard } from './useDashboardQueries'

const PRESET_LABEL = { '7-ngay': 'last7', '30-ngay': 'last30', 'thang-nay': 'thisMonth', 'tuy-chon': 'custom' } as const satisfies Record<PeriodPreset, string>

const DEFAULT_SELECTION: PeriodSelection = { preset: DEFAULT_PERIOD, from: '', to: '' }

/**
 * Tab Tổng quan của quản lý công ty (bảng điều khiển của web, phần đọc, một cột cho điện thoại). Trên dải trời (mockup `AppQuanLyTongQuan`):
 * kỳ báo cáo (7 ngày · 30 ngày · tháng này · tuỳ chọn, mặc định 30 ngày; khoảng ngày của kỳ nằm dưới tiêu đề) và năm số của kỳ kèm nguồn.
 * Bên dưới: danh sách lối tắt tới các màn chỉ xem (`shortcuts.ts`, hiện cả khi số đang tải hay lỗi), ba biểu đồ của web (lấp đầy theo
 * ngày, chuyến theo trạng thái, khối lượng đã giao theo xe), trạng thái đội xe, tối đa mười chuyến gần nhất — chạm mở Chi tiết chuyến khi màn chuyến cùng nguồn —, rồi Xuất báo cáo thành PDF. Kỳ không
 * có chuyến thì một câu thay phần của chuyến, thẻ đội xe vẫn hiện (không theo kỳ). Không "so với kỳ trước", không số nghĩ ra; màn không có
 * nút chính. Mỗi kỳ đọc một lần (máy chủ tính số theo kỳ); đổi kỳ giữ số cũ tới khi số mới về. Kéo xuống để đọc lại; lỗi đọc lại khi đã có
 * số thì giữ số, kèm một dải lỗi ở đầu.
 */
export function OverviewScreen() {
  const t = useT()
  const format = useFormat()
  const [selection, setSelection] = useState<PeriodSelection>(DEFAULT_SELECTION)
  // Số thứ tự của lần mở tờ kỳ tuỳ chọn: mỗi lần mở là một form mới, điền sẵn kỳ đang xem
  const [sheet, setSheet] = useState({ open: false, opening: 0 })
  const query = useDashboard(selection)
  const refresh = useRefreshDashboard()
  const summary = query.data
  const chips: FilterChip<PeriodPreset>[] = PERIOD_PRESETS.map((value) => ({ value, label: t(`manager.period.presets.${PRESET_LABEL[value]}`) }))
  const closeSheet = () => setSheet(({ opening }) => ({ open: false, opening }))
  const choose = (preset: PeriodPreset) => {
    if (preset === 'tuy-chon') setSheet(({ opening }) => ({ open: true, opening: opening + 1 }))
    else setSelection({ preset, from: '', to: '' })
  }

  return (
    <Screen
      title={t('overview.title')}
      actions={<WorkActions page="/tong-quan" title={t('overview.title')} />}
      below={summary ? <PeriodRange range={summary.period} /> : undefined}
      hero={
        <>
          <FilterChips label={t('manager.period.label')} chips={chips} selected={selection.preset} onPress={choose} formatCount={format.integer} onSky />
          {summary ? <KpiTiles summary={summary} /> : null}
        </>
      }
      scroll
      refresh={refresh}>
      {summary && query.isError ? <Banner tone="danger">{dataErrorMessage(query.error, t)}</Banner> : null}
      <ShortcutGrid shortcuts={SHORTCUTS} />
      {summary ? (
        <Content summary={summary} />
      ) : query.isError ? (
        <ErrorState message={dataErrorMessage(query.error, t)} onRetry={() => void query.refetch()} />
      ) : (
        <LoadingState label={t('manager.loading')} shape="detail" />
      )}
      <PeriodSheet
        key={sheet.opening}
        range={summary?.period ?? resolvePeriod(selection, vnDate(new Date()))}
        open={sheet.open}
        onClose={closeSheet}
        onDone={(range) => {
          setSelection({ preset: 'tuy-chon', ...range })
          closeSheet()
        }}
      />
    </Screen>
  )
}

function Content({ summary }: { summary: DashboardSummary }) {
  const t = useT()
  const { tripLinks } = useDashboardCapabilities()
  if (summary.tripCount === 0) {
    return (
      <>
        <EmptyState title={t('manager.empty.title')} description={t('overview.emptyDescription')} />
        <FleetCard vehicles={summary.vehicles} />
      </>
    )
  }
  return (
    <>
      <FillByDayCard days={summary.fillByDay} mock={summary.fill.isMockResult} />
      <StatusCountsCard entries={summary.tripsByStatus} total={summary.tripCount} />
      <WeightByVehicleCard vehicles={summary.byVehicle} />
      <FleetCard vehicles={summary.vehicles} />
      <RecentTripsCard trips={summary.trips} total={summary.tripCount} linked={tripLinks} />
      <ExportReport summary={summary} />
    </>
  )
}

/** Khoảng ngày của kỳ đang chọn, dưới tiêu đề; đổi kỳ thì trình đọc màn hình đọc khoảng mới. */
function PeriodRange({ range }: { range: DateRange }) {
  const { colors } = useTheme()
  const t = useT()
  const format = useFormat()
  const text = t('manager.period.range', { from: format.date(calendarDate(range.from)), to: format.date(calendarDate(range.to)) })
  return (
    <AppText color={colors.skyText2} accessibilityLabel={`${t('manager.period.label')}: ${text}`} accessibilityLiveRegion="polite">
      {text}
    </AppText>
  )
}
