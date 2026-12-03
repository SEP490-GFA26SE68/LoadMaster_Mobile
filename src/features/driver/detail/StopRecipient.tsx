import { Navigation, Phone } from 'lucide-react-native'
import { Linking, View } from 'react-native'

import { AppText } from '@/components/AppText'
import { Button } from '@/components/Button'
import { useFormat, useT } from '@/lib/i18n'
import { createStyles, useTheme } from '@/theme/theme'
import { space } from '@/theme/tokens'

import type { DriverTripDetailStop } from '../driver-model'
import { DetailRow } from './DetailRow'

/** Người nhận ở điểm: nhãn nhỏ, tên và số điện thoại bằng chữ thường, rồi hai nút phụ chỉ đường và gọi điện — không ô màu. */
export function StopRecipient({ stop }: { readonly stop: DriverTripDetailStop }) {
  const { colors } = useTheme()
  const styles = useStyles()
  const t = useT()
  const destination = stop.address || (stop.lat && stop.lng ? `${stop.lat},${stop.lng}` : '')

  return (
    <View style={styles.section}>
      <View style={styles.info}>
        <AppText variant="meta" color={colors.text3}>
          {t('driver.detail.customerInfo')}
        </AppText>
        <AppText variant="label">{stop.contactName ?? t('driver.detail.contact')}</AppText>
        {stop.contactPhone ? <AppText color={colors.text2}>{stop.contactPhone}</AppText> : null}
      </View>
      {destination || stop.contactPhone ? (
        <View style={styles.actions}>
          {destination ? (
            <Button
              icon={Navigation}
              variant="secondary"
              style={styles.action}
              onPress={() => void Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}`)}>
              {t('driver.detail.navigate')}
            </Button>
          ) : null}
          {stop.contactPhone ? (
            <Button icon={Phone} variant="secondary" style={styles.action} onPress={() => void Linking.openURL(`tel:${stop.contactPhone}`)}>
              {t('driver.detail.call')}
            </Button>
          ) : null}
        </View>
      ) : null}
    </View>
  )
}

/** Giờ đến dự kiến và hạn giao của điểm: hai dòng nhãn — giá trị ngăn bằng đường mảnh. */
export function StopTimes({ stop }: { readonly stop: DriverTripDetailStop }) {
  const t = useT()
  const format = useFormat()
  if (!stop.plannedArrival && !stop.deadline) return null
  const dated = (at: string) => t('driver.timing.dated', { time: format.time(at), date: format.date(at) })

  return (
    <View>
      {stop.plannedArrival ? <DetailRow label={t('driver.detail.plannedArrival')} value={dated(stop.plannedArrival)} divided /> : null}
      {stop.deadline ? <DetailRow label={t('driver.detail.deadline')} value={dated(stop.deadline)} divided /> : null}
    </View>
  )
}

const useStyles = createStyles(() => ({
  section: { gap: space[3] },
  info: { gap: 2 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: space[2] },
  action: { flexGrow: 1, flexBasis: 140 },
}))
