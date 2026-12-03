import { View } from 'react-native'

import { AppText } from '@/components/AppText'
import { Card } from '@/components/Card'
import { useFormat, useT } from '@/lib/i18n'
import type { VehicleStatus } from '@/lib/mock-db'
import { createStyles, useTheme } from '@/theme/theme'
import { space } from '@/theme/tokens'

import type { DashboardSummary } from '../dashboard-summary'

/** Xe Ngừng sử dụng (`retired`) là dòng xám riêng bên dưới, chỉ khi nguồn có số. */
type ActiveStatus = Exclude<VehicleStatus, 'retired'>

const STATUSES: readonly ActiveStatus[] = ['available', 'in_use', 'maintenance']

/**
 * "Trạng thái đội xe" (như `FleetStatusCard` của web): số xe đang phục vụ chuyến trên tổng, rồi ba trạng thái. Đếm trên cả đội lúc đọc
 * kho, không theo kỳ — thẻ nói rõ điều đó. Mỗi trạng thái một dòng "tên — số" ngăn bằng đường mảnh, không ô icon màu; số cùng màu chữ.
 * Màn Đội xe mở từ lối tắt, thẻ không có lối riêng. Máy chủ đếm thêm xe Ngừng sử dụng: thẻ thêm dòng đó chỉ khi nguồn có số.
 */
export function FleetCard({ vehicles }: { vehicles: DashboardSummary['vehicles'] }) {
  const { colors } = useTheme()
  const styles = useStyles()
  const t = useT()
  const format = useFormat()
  const inUse = format.integer(vehicles.inUse)
  const ratio = t('manager.fleet.ratio', { total: format.integer(vehicles.total) })
  const { retired } = vehicles.byStatus
  const rows = [
    ...STATUSES.map((status) => ({ key: status, count: vehicles.byStatus[status], label: t(`overview.fleetStatus.${status}`) })),
    ...(retired === undefined ? [] : [{ key: 'retired', count: retired, label: t('officeServer.overview.retired') }]),
  ]
  return (
    <Card>
      <AppText variant="heading" accessibilityRole="header">
        {t('manager.fleet.title')}
      </AppText>
      <View accessible accessibilityLabel={`${inUse} ${ratio}`} style={styles.ratio}>
        <AppText variant="title" style={styles.number}>
          {inUse}
        </AppText>
        <AppText color={colors.text2}>{ratio}</AppText>
      </View>
      <View>
        {rows.map(({ key, label, ...row }) => {
          const count = format.integer(row.count)
          return (
            <View key={key} accessible accessibilityLabel={`${label}: ${count}`} style={styles.row}>
              <AppText color={colors.text2} style={styles.label}>
                {label}
              </AppText>
              <AppText variant="label" style={styles.number}>
                {count}
              </AppText>
            </View>
          )
        })}
      </View>
      <AppText color={colors.text3}>{t('manager.fleet.note')}</AppText>
    </Card>
  )
}

const useStyles = createStyles(({ colors }) => ({
  ratio: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', columnGap: space[2] },
  row: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: space[3],
    paddingVertical: space[3],
    borderTopWidth: 1,
    borderTopColor: colors.lineSoft,
  },
  label: { flexShrink: 1 },
  number: { fontVariant: ['tabular-nums'] },
}))
