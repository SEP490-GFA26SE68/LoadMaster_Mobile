import { StyleSheet, View } from 'react-native'

import { AppText } from '@/components/AppText'
import { Button } from '@/components/Button'
import { Card } from '@/components/Card'
import { Screen } from '@/components/Screen'
import { VehicleNameText } from '@/components/VehicleLine'
import { calendarDate } from '@/lib/calendar-date'
import { useFormat, useT } from '@/lib/i18n'
import type { Revision, Trip } from '@/lib/mock-db'
import { useTheme } from '@/theme/theme'
import { space } from '@/theme/tokens'

import { DamagedList, FinishedSkyStats, StopTallyList } from './finished/FinishedFigures'
import { loadingProgress, stopTallies } from './loading-session'
import { SessionExitButton } from './SessionExitButton'
import { useLeaveSession } from './useLeaveSession'
import { useSessionScene } from './useSessionScene'
import { useWarehouseTrips } from './useWarehouseQueries'

export type LoadingFinishedViewProps = {
  /** Chuyến kho đã xếp xong (pha `loaded` trở đi). */
  readonly trip: Trip
  /** Phương án kho đã xếp theo (`warehousePlan`). */
  readonly plan: Revision
}

/**
 * Màn "Xếp xong — chờ xuất phát" của phiên kho (như `LoadingFinished` của web, cỡ điện thoại, một cột): tiêu đề và hai ô số (đã xếp trên
 * tổng, bỏ lại kho) đặt trên dải trời (`hero` — màn có một đối tượng chính), rồi kiện hỏng bỏ lại kho, "Theo điểm giao", số kiện đối chiếu
 * bằng nhãn, tuyến · xe · ngày chạy (xe
 * chỉ khi chuyến còn trong danh sách của kho). Không có tên hay số điện thoại tài xế: màn không có nguồn đó. Mở lại chuyến đã xếp xong — kể
 * cả khi xe đã đi giao — cũng ra màn này, chỉ đọc.
 *
 * Chân màn: "Về danh sách chuyến" là nút chính duy nhất.
 */
export function LoadingFinishedView({ trip, plan }: LoadingFinishedViewProps) {
  const { colors } = useTheme()
  const t = useT()
  const leave = useLeaveSession()
  const model = useSessionScene(trip, plan)
  const progress = loadingProgress(model.placements, trip.loading)
  const tallies = stopTallies(model.stops, model.placements, progress.damaged)
  const loadedByQr = trip.loading?.steps.filter((step) => step.outcome === 'loaded' && step.via === 'qr').length ?? 0
  // Tên xe từ danh sách chuyến của kho (cùng khoá truy vấn); xe đã đi giao thì chuyến không còn trong danh sách nên không có dòng xe
  const vehicleName = useWarehouseTrips().data?.find((row) => row.id === trip.id)?.vehicleName
  const footer = <Button onPress={leave}>{t('warehouse.backToList')}</Button>
  const hero = (
    <View style={styles.hero}>
      <AppText variant="title" color={colors.skyText} accessibilityRole="header">
        {t('warehouse.finished.title', { tripId: trip.id })}
      </AppText>
      {trip.phase === 'loaded' ? <AppText color={colors.skyText2}>{t('warehouse.finished.description')}</AppText> : null}
      <FinishedSkyStats loaded={progress.loaded} total={progress.total} left={progress.damaged.length} />
    </View>
  )

  return (
    <Screen title={trip.id} leading={<SessionExitButton />} hero={hero} scroll footer={footer}>
      <DamagedList damaged={progress.damaged} />
      <StopTallyList tallies={tallies} />
      {loadedByQr > 0 ? <AppText color={colors.text2}>{t('warehouse.scan.recordedByQr', { count: loadedByQr })}</AppText> : null}
      <TripInfo trip={trip} vehicleName={vehicleName} />
    </Screen>
  )
}

/** Tuyến, xe, ngày chạy của chuyến: mỗi dòng một phần tử đọc "nhãn: giá trị". Tên dài xuống dòng, không cắt. */
function TripInfo({ trip, vehicleName }: { trip: Pick<Trip, 'name' | 'scheduledDate'>; vehicleName: string | undefined }) {
  const { colors } = useTheme()
  const t = useT()
  const format = useFormat()
  const rows = [
    { label: t('warehouse.header.trip'), value: trip.name, vehicle: false },
    ...(vehicleName === undefined ? [] : [{ label: t('warehouse.list.vehicle'), value: vehicleName, vehicle: true }]),
    { label: t('warehouse.list.date'), value: format.date(calendarDate(trip.scheduledDate)), vehicle: false },
  ]
  return (
    <Card>
      {rows.map(({ label, value, vehicle }) => (
        <View key={label} accessible accessibilityLabel={`${label}: ${value}`} style={styles.info}>
          <AppText color={colors.text3}>{label}</AppText>
          {vehicle ? <VehicleNameText name={value} variant="label" /> : <AppText variant="label">{value}</AppText>}
        </View>
      ))}
    </Card>
  )
}

const styles = StyleSheet.create({
  hero: { gap: space[3] },
  info: { gap: 2 },
})
