import { View } from 'react-native'

import { AppText } from '@/components/AppText'
import { Card } from '@/components/Card'
import { useFormat, useT } from '@/lib/i18n'
import { createStyles, useTheme } from '@/theme/theme'
import { space } from '@/theme/tokens'

import type { DashboardSummary } from '../dashboard-summary'
import { ShareBar } from './ShareBar'

/**
 * "Khối lượng đã giao theo xe" của kỳ (biểu đồ cột của web thành danh sách thanh ngang): chỉ xe đã giao được hàng, nhiều nhất trước — tên
 * xe, khối lượng, tỷ lệ trên tổng đã giao. Thanh dài theo xe nhiều nhất, để so các xe với nhau.
 */
export function WeightByVehicleCard({ vehicles }: { vehicles: DashboardSummary['byVehicle'] }) {
  const { colors } = useTheme()
  const styles = useStyles()
  const t = useT()
  const format = useFormat()
  const delivered = vehicles.filter((vehicle) => vehicle.deliveredWeightKg > 0)
  const total = delivered.reduce((sum, vehicle) => sum + vehicle.deliveredWeightKg, 0)
  const most = Math.max(0, ...delivered.map((vehicle) => vehicle.deliveredWeightKg))
  return (
    <Card>
      <AppText variant="heading" accessibilityRole="header">
        {t('manager.charts.vehicles.title')}
      </AppText>
      {delivered.length === 0 ? (
        <AppText color={colors.text2}>{t('manager.charts.vehicles.empty')}</AppText>
      ) : (
        <>
          <AppText color={colors.text3}>{t('manager.charts.vehicles.note')}</AppText>
          {delivered.map(({ vehicleId, vehicleName, deliveredWeightKg }) => {
            const facts = { vehicle: vehicleName, weight: format.weight(deliveredWeightKg), share: format.percent((deliveredWeightKg / total) * 100) }
            return (
              <View key={vehicleId} accessible accessibilityLabel={t('overview.vehicleRowA11y', facts)} style={styles.row}>
                <AppText>{facts.vehicle}</AppText>
                <AppText variant="label" style={styles.number}>
                  {t('overview.vehicleRow', facts)}
                </AppText>
                <ShareBar percent={(deliveredWeightKg / most) * 100} />
              </View>
            )
          })}
        </>
      )}
    </Card>
  )
}

const useStyles = createStyles(({ colors }) => ({
  row: { gap: space[1], paddingTop: space[3], borderTopWidth: 1, borderTopColor: colors.lineSoft },
  number: { fontVariant: ['tabular-nums'] },
}))
