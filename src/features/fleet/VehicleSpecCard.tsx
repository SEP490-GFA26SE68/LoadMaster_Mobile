import { View } from 'react-native'

import { AppText } from '@/components/AppText'
import { Card } from '@/components/Card'
import { Fact } from '@/components/Fact'
import { useFormat, useT } from '@/lib/i18n'

import type { VehicleDetail } from './fleet-model'

/** Thông số xe đã khai, như bảng thông số xe của Planner web: mục chưa khai thì không có dòng. */
export function VehicleSpecCard({ vehicle }: { vehicle: VehicleDetail }) {
  const t = useT()
  const format = useFormat()
  const { facts, payloadKg } = vehicle
  const { lengthCm, widthCm, heightCm, door, clearanceCm, axleCount, frontLimitKg, rearLimitKg, bodyStyle } = facts

  return (
    <Card>
      <AppText variant="heading" accessibilityRole="header">
        {t('companyFleet.detail.specs')}
      </AppText>
      <View>
        <Fact label={t('companyFleet.detail.interior')} value={format.dimensions(lengthCm, widthCm, heightCm)} code />
        <Fact label={t('companyFleet.detail.volume')} value={format.volumeM3(lengthCm * widthCm * heightCm)} code />
        {door === null ? null : <Fact label={t('companyFleet.detail.door')} value={format.widthByHeight(door.widthCm, door.heightCm)} code />}
        {clearanceCm === null ? null : <Fact label={t('companyFleet.detail.clearance')} value={format.length(clearanceCm)} code />}
        {payloadKg === null ? null : <Fact label={t('companyFleet.detail.payload')} value={format.weight(payloadKg)} code />}
        {axleCount === null ? null : <Fact label={t('companyFleet.detail.axles')} value={format.integer(axleCount)} code />}
        {frontLimitKg === null ? null : <Fact label={t('companyFleet.detail.frontLimit')} value={format.weight(frontLimitKg)} code />}
        {rearLimitKg === null ? null : <Fact label={t('companyFleet.detail.rearLimit')} value={format.weight(rearLimitKg)} code />}
        {bodyStyle === null ? null : <Fact label={t('companyFleet.detail.bodyStyle')} value={t(`companyFleet.bodyStyles.${bodyStyle}`)} />}
      </View>
    </Card>
  )
}

/** Vật cản trong thùng đếm theo loại; xe không khai vật cản thì không có thẻ. */
export function VehicleObstacleCard({ vehicle }: { vehicle: VehicleDetail }) {
  const t = useT()
  const format = useFormat()
  if (vehicle.facts.obstacles.length === 0) return null

  return (
    <Card>
      <AppText variant="heading" accessibilityRole="header">
        {t('companyFleet.detail.obstacles')}
      </AppText>
      <View>
        {vehicle.facts.obstacles.map(({ type, count }) => (
          <Fact key={type} label={t(`common.obstacleTypes.${type}`)} value={format.integer(count)} code />
        ))}
      </View>
    </Card>
  )
}
