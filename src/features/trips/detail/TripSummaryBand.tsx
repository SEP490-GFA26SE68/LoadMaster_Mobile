import { StyleSheet, View } from 'react-native'

import { AppText } from '@/components/AppText'
import { TripStatusChip, TripSubStatusTag } from '@/components/TripStatus'
import { VehicleNameText } from '@/components/VehicleLine'
import { calendarDate } from '@/lib/calendar-date'
import { useFormat, useT } from '@/lib/i18n'
import { vnClock } from '@/lib/mock-db'
import { useTheme } from '@/theme/theme'
import { space } from '@/theme/tokens'
import type { TripSubStatus } from '@/types/trip'

import type { FullTripDetail } from '../trips-model'

/**
 * Phần trên dải trời của Chi tiết chuyến (`hero`, cuộn cùng nội dung) (như dải `PageHero` của web): tên chuyến; chip trạng thái cùng các dòng phụ
 * (phương án, tiến độ kho, điểm trễ hạn, xác nhận tay chờ duyệt); rồi dòng "Ngày chạy 24/09/2026, xuất phát 08:00 · xe · tài xế" — giờ
 * xuất phát theo giờ Việt Nam. Mã chuyến là tiêu đề của màn.
 */
export function TripSummaryBand({ detail }: { detail: FullTripDetail }) {
  const { colors } = useTheme()
  const t = useT()
  const format = useFormat()
  const { trip, vehicle, driver } = detail
  const subs = [detail.sub, detail.extraSub].filter((sub): sub is TripSubStatus => sub !== null)
  const departs = `${t('trips.detail.runDate')} ${format.date(calendarDate(trip.scheduledDate))}${t('trips.detail.departsAt')} ${vnClock(new Date(trip.departureAt))}`
  const driverText = trip.driverId === null ? t('trips.detail.noDriver') : `${t('trips.detail.driver')} ${driver?.fullName ?? trip.driverId}`
  return (
    <View style={styles.band}>
      <AppText variant="heading" color={colors.skyText}>
        {trip.name}
      </AppText>
      <View style={styles.chips}>
        <TripStatusChip status={detail.status} onSky />
        {subs.map((sub) => (
          <TripSubStatusTag key={sub.kind} sub={sub} onSky />
        ))}
      </View>
      {/* Một dòng chữ: ngày chạy · xe (biển số mono) · tài xế */}
      <AppText color={colors.skyText2}>
        {`${departs} · `}
        <VehicleNameText name={vehicle.name} color={colors.skyText2} />
        {` · ${driverText}`}
      </AppText>
    </View>
  )
}

const styles = StyleSheet.create({
  band: { gap: space[2] },
  chips: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space[2] },
})
